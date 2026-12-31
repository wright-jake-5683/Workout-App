import UIKit
import UserNotifications

private let restAlertID = "rest-over"

/// Tells iOS when a rest ends, so the alert arrives with the phone locked or another app open.
/// iOS doesn't show it while Kestrel is on screen. The page makes its own sound there.
@MainActor
final class RestAlert {
    private let center = UNUserNotificationCenter.current()
    private var latest = 0

    init() {
        // Opening Kestrel answers the alert, so it shouldn't stay in Notification Center.
        NotificationCenter.default.addObserver(
            forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
        ) { _ in
            UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: [restAlertID])
        }
    }

    /// Replaces any alert already waiting. iOS asks for permission the first time only.
    /// Returns "scheduled", "denied", or "replaced" when the rest changed or ended during the question.
    func schedule(at end: Date, next: String, sound: Bool) async throws -> String {
        cancel()
        let request = latest
        guard try await center.requestAuthorization(options: [.alert, .sound]) else { return "denied" }
        let wait = end.timeIntervalSinceNow
        guard request == latest, wait > 0 else { return "replaced" }
        let content = UNMutableNotificationContent()
        content.title = "Rest over"
        content.body = next.isEmpty ? "Time for your next set." : "Next: " + next
        content.sound = sound ? .default : nil
        try await center.add(UNNotificationRequest(
            identifier: restAlertID,
            content: content,
            trigger: UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false)
        ))
        return "scheduled"
    }

    func cancel() {
        latest += 1
        center.removePendingNotificationRequests(withIdentifiers: [restAlertID])
        center.removeDeliveredNotifications(withIdentifiers: [restAlertID])
    }
}
