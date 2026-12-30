import Foundation

/// All journal operations go through this actor. A save is durable before it is acknowledged.
actor JournalStore {
    private let directory: URL

    init(directory: URL? = nil) {
        self.directory = directory ?? FileManager.default.urls(
            for: .applicationSupportDirectory, in: .userDomainMask
        )[0].appendingPathComponent("Kestrel", isDirectory: true)
    }

    private var file: URL { directory.appendingPathComponent("journal.json") }

    private func load() throws -> Data? {
        do {
            return try Data(contentsOf: file)
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile {
            return nil
        }
    }

    private func revision(of data: Data) throws -> Int {
        guard let snapshot = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let revision = snapshot["revision"] as? Int, revision >= 1,
              let book = snapshot["book"] as? [String: Any],
              book["days"] is [String: Any],
              book["goals"] is [String: Any],
              book["plan"] is [String: Any] else {
            throw CocoaError(.fileReadCorruptFile)
        }
        return revision
    }

    func read() throws -> String {
        guard let data = try load() else { return "" }
        _ = try revision(of: data)
        guard let text = String(data: data, encoding: .utf8) else {
            throw CocoaError(.fileReadCorruptFile)
        }
        return text
    }

    func save(_ text: String, replacing: Bool) throws -> String {
        let data = Data(text.utf8)
        let next = try revision(of: data)
        if !replacing {
            let current: Int
            if let existing = try load() {
                current = try revision(of: existing)
            } else {
                current = 0
            }
            guard next - 1 == current else { return "conflict" }
        }
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        try data.write(to: file, options: [.atomic, .completeFileProtection])
        return "ok"
    }
}
