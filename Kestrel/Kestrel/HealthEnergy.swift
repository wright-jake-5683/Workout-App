import Foundation
import HealthKit

/// Reads daily energy totals from Apple Health. Kestrel never writes to Health and doesn't store what it reads.
@MainActor
final class HealthEnergy {
    private let store = HKHealthStore()
    private let active = HKQuantityType(.activeEnergyBurned)
    private let resting = HKQuantityType(.basalEnergyBurned)

    private let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .current
        return calendar
    }()

    private func dayFormatter() -> DateFormatter {
        let formatter = DateFormatter()
        formatter.calendar = calendar
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = calendar.timeZone
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter
    }

    /// "unavailable", "ask" or "connected". Health never reveals whether reading was allowed,
    /// so "connected" only means the permission sheet has been answered.
    func status() async throws -> String {
        guard HKHealthStore.isHealthDataAvailable() else { return "unavailable" }
        let request = try await store.statusForAuthorizationRequest(toShare: [], read: [active, resting])
        return request == .unnecessary ? "connected" : "ask"
    }

    func connect() async throws -> String {
        guard HKHealthStore.isHealthDataAvailable() else { return "unavailable" }
        try await store.requestAuthorization(toShare: [], read: [active, resting])
        return try await status()
    }

    /// JSON keyed by local date: {"2026-12-30": {"active": 412.5, "resting": 1720.1}}. Both dates are included.
    func days(from first: String, through last: String) async throws -> String {
        let formatter = dayFormatter()
        guard let start = formatter.date(from: first), let lastDay = formatter.date(from: last),
              let end = calendar.date(byAdding: .day, value: 1, to: lastDay), start < end,
              end.timeIntervalSince(start) < 60 * 86_400 else {
            throw CocoaError(.formatting)
        }
        var result: [String: [String: Double]] = [:]
        for (name, type) in [("active", active), ("resting", resting)] {
            for (date, kilocalories) in try await totals(of: type, from: start, to: end) {
                result[formatter.string(from: date), default: [:]][name] = kilocalories
            }
        }
        let data = try JSONSerialization.data(withJSONObject: result)
        return String(decoding: data, as: UTF8.self)
    }

    /// Statistics merge iPhone and Apple Watch samples, so overlapping sources aren't counted twice.
    private func totals(of type: HKQuantityType, from start: Date, to end: Date) async throws -> [(Date, Double)] {
        let range = HKQuery.predicateForSamples(withStart: start, end: end)
        let query = HKStatisticsCollectionQueryDescriptor(
            predicate: .quantitySample(type: type, predicate: range),
            options: .cumulativeSum,
            anchorDate: start,
            intervalComponents: DateComponents(day: 1)
        )
        do {
            return try await query.result(for: store).statistics().compactMap { day in
                guard day.startDate >= start, day.startDate < end,
                      let total = day.sumQuantity()?.doubleValue(for: .kilocalorie()) else { return nil }
                return (day.startDate, total)
            }
        } catch let error as HKError where error.code == .errorNoData {
            return []
        }
    }
}
