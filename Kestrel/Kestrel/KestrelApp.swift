import Security
import SwiftUI
import UIKit
import WebKit

@main
struct KestrelApp: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 16 / 255, green: 17 / 255, blue: 18 / 255).ignoresSafeArea()
                if let page = Bundle.main.url(forResource: "app", withExtension: "html", subdirectory: "Web") {
                    LocalJournalView(page: page).ignoresSafeArea(.container)
                } else {
                    Text("Kestrel couldn’t find its bundled files. Rebuild the app with the Web folder in Copy Bundle Resources.")
                        .padding()
                }
            }
            .preferredColorScheme(.dark)
        }
    }
}

@MainActor
private struct LocalJournalView: UIViewRepresentable {
    let page: URL
    func makeCoordinator() -> Coordinator { Coordinator(page: page) }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = .audio
        configuration.userContentController.addScriptMessageHandler(
            context.coordinator, contentWorld: .page, name: "kestrel"
        )
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = context.coordinator
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.keyboardDismissMode = .interactive
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.backgroundColor = .clear
        view.allowsBackForwardNavigationGestures = false
        view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    static func dismantleUIView(_ uiView: WKWebView, coordinator: Coordinator) {
        uiView.configuration.userContentController.removeScriptMessageHandler(forName: "kestrel", contentWorld: .page)
        uiView.navigationDelegate = nil
    }

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
        private let page: URL
        private let journal = JournalStore()
        private let health = HealthEnergy()
        private let rest = RestAlert()
        private let referenceSites: Set<String> = [
            "acsm.org", "www.cdc.gov", "pmc.ncbi.nlm.nih.gov", "www.nhs.uk"
        ]

        init(page: URL) {
            self.page = page
            super.init()
        }

        private func isBundledPage(_ url: URL?) -> Bool {
            guard let url, url.isFileURL else { return false }
            return url.resolvingSymlinksInPath().path == page.resolvingSymlinksInPath().path
        }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) {
            let url = navigationAction.request.url
            if isBundledPage(url) {
                decisionHandler(.allow)
                return
            }
            decisionHandler(.cancel)
            // A reference tapped in the guide can open in Safari, outside the journal.
            if navigationAction.navigationType == .linkActivated, let url,
               url.scheme == "https", let host = url.host, referenceSites.contains(host) {
                UIApplication.shared.open(url)
            }
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        }

        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage,
                                   replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
            guard message.name == "kestrel", message.frameInfo.isMainFrame,
                  let webView = message.webView, isBundledPage(webView.url),
                  let body = message.body as? [String: Any],
                  let operation = body["operation"] as? String else {
                replyHandler(nil, "Kestrel accepts messages only from its bundled app.")
                return
            }
            let data = body["data"] as? String
            if operation == "export" {
                do {
                    guard let data else { throw CocoaError(.fileReadCorruptFile) }
                    try shareBackup(data, from: webView)
                    replyHandler("ok", nil)
                } catch {
                    replyHandler(nil, "Couldn’t present the backup.")
                }
                return
            }
            if operation.hasPrefix("login") {
                do {
                    guard let key = body["key"] as? String, key.hasPrefix("kestrel-login") else {
                        throw CocoaError(.formatting)
                    }
                    switch operation {
                    case "loginRead":
                        replyHandler(try LoginStore.read(key) ?? "", nil)
                    case "loginWrite":
                        guard let data else { throw CocoaError(.formatting) }
                        try LoginStore.write(data, for: key)
                        replyHandler("ok", nil)
                    case "loginClear":
                        try LoginStore.clear(key)
                        replyHandler("ok", nil)
                    default:
                        replyHandler(nil, "Unknown login request.")
                    }
                } catch {
                    replyHandler(nil, "Couldn’t access the saved login.")
                }
                return
            }
            if operation.hasPrefix("health") {
                Task { @MainActor in
                    do {
                        switch operation {
                        case "healthStatus":
                            replyHandler(try await health.status(), nil)
                        case "healthConnect":
                            replyHandler(try await health.connect(), nil)
                        case "healthRead":
                            guard let from = body["from"] as? String, let to = body["to"] as? String else {
                                throw CocoaError(.formatting)
                            }
                            replyHandler(try await health.days(from: from, through: to), nil)
                        default:
                            replyHandler(nil, "Unknown Health request.")
                        }
                    } catch {
                        replyHandler(nil, "Couldn’t read Apple Health.")
                    }
                }
                return
            }
            if operation == "restCancel" {
                rest.cancel()
                replyHandler("ok", nil)
                return
            }
            if operation == "restSchedule" {
                // `at` is milliseconds since 1970, as JavaScript counts time.
                guard let at = body["at"] as? Double else {
                    replyHandler(nil, "The rest has no end time.")
                    return
                }
                let next = body["next"] as? String ?? ""
                let sound = body["sound"] as? Bool ?? true
                Task { @MainActor in
                    do {
                        replyHandler(try await rest.schedule(at: Date(timeIntervalSince1970: at / 1000), next: next, sound: sound), nil)
                    } catch {
                        replyHandler(nil, "Couldn’t schedule the rest alert.")
                    }
                }
                return
            }
            Task { @MainActor in
                do {
                    switch operation {
                    case "read":
                        let stored = try await journal.read()
                        replyHandler(stored, nil)
                    case "write", "replace":
                        guard let data else { throw CocoaError(.fileReadCorruptFile) }
                        let saved = try await journal.save(data, replacing: operation == "replace")
                        replyHandler(saved, nil)
                    default:
                        replyHandler(nil, "Unknown journal request.")
                    }
                } catch {
                    replyHandler(nil, "Couldn’t access the journal. Check device storage and unlock the phone.")
                }
            }
        }

        private func shareBackup(_ text: String, from webView: WKWebView) throws {
            guard var presenter = webView.window?.rootViewController else {
                throw CocoaError(.fileWriteUnknown)
            }
            while let presented = presenter.presentedViewController { presenter = presented }
            let folder = FileManager.default.temporaryDirectory
                .appendingPathComponent(UUID().uuidString, isDirectory: true)
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let backup = folder.appendingPathComponent("Kestrel-journal.json")
            try Data(text.utf8).write(to: backup, options: [.atomic, .completeFileProtection])
            let sheet = UIActivityViewController(activityItems: [backup], applicationActivities: nil)
            sheet.popoverPresentationController?.sourceView = webView
            sheet.popoverPresentationController?.sourceRect = CGRect(
                x: webView.bounds.midX, y: webView.bounds.midY, width: 1, height: 1
            )
            sheet.completionWithItemsHandler = { _, _, _, _ in
                try? FileManager.default.removeItem(at: folder)
            }
            presenter.present(sheet, animated: true)
        }
    }
}

/// The Friends login. It stays in this phone's Keychain, apart from the journal and its backups.
private enum LoginStore {
    private static func query(_ key: String) -> [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "Kestrel login",
            kSecAttrAccount as String: key
        ]
    }

    private static func check(_ status: OSStatus) throws {
        guard status == errSecSuccess else { throw NSError(domain: NSOSStatusErrorDomain, code: Int(status)) }
    }

    static func read(_ key: String) throws -> String? {
        var search = query(key)
        search[kSecReturnData as String] = true
        search[kSecMatchLimit as String] = kSecMatchLimitOne
        var found: CFTypeRef?
        let status = SecItemCopyMatching(search as CFDictionary, &found)
        if status == errSecItemNotFound { return nil }
        try check(status)
        return (found as? Data).flatMap { String(data: $0, encoding: .utf8) }
    }

    static func write(_ text: String, for key: String) throws {
        let value: [String: Any] = [
            kSecValueData as String: Data(text.utf8),
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        ]
        let status = SecItemUpdate(query(key) as CFDictionary, value as CFDictionary)
        if status == errSecItemNotFound {
            try check(SecItemAdd(query(key).merging(value) { $1 } as CFDictionary, nil))
        } else {
            try check(status)
        }
    }

    static func clear(_ key: String) throws {
        let status = SecItemDelete(query(key) as CFDictionary)
        if status != errSecItemNotFound { try check(status) }
    }
}
