import SwiftUI

// Codex-style token activity heatmap: calendar-aligned columns of weeks,
// blue intensity ramp, month labels, hover tooltip, and the stats strip.

struct TokenHeatmapView: View {
    let days: [CostSummary.DayPoint]
    @State private var hovered: HoverInfo?

    private let gap: CGFloat = 4
    private let maxCell: CGFloat = 22

    private var tokensByDay: [String: Double] {
        var out: [String: Double] = [:]
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        for d in days where d.tokens > 0 { out[f.string(from: d.date)] = d.tokens }
        return out
    }

    /// Grid starts on the Sunday of the week containing the earliest record.
    /// Each column is exactly 7 consecutive days — no calendar-component drift.
    private var columns: [[Date?]] {
        var cal = Calendar.current
        cal.firstWeekday = 1 // Sunday
        let today = cal.startOfDay(for: Date())
        let earliest = days.map(\.date).min() ?? today
        var start = cal.startOfDay(for: earliest)
        // Walk back to Sunday.
        while cal.component(.weekday, from: start) != 1 {
            start = cal.date(byAdding: .day, value: -1, to: start)!
        }
        // Walk forward day-by-day, chunking into weeks.
        var cols: [[Date?]] = []
        var current: [Date?] = []
        var cursor = start
        while cursor <= today {
            if current.count == 7 {
                cols.append(current)
                current = []
            }
            current.append(cursor)
            cursor = cal.date(byAdding: .day, value: 1, to: cursor)!
        }
        if !current.isEmpty {
            while current.count < 7 { current.append(nil) }
            cols.append(current)
        }
        return cols
    }

    private var monthLabels: [(index: Int, label: String)] {
        let f = DateFormatter(); f.dateFormat = "MMM"
        var out: [(Int, String)] = []
        var last = ""
        for (i, col) in columns.enumerated() {
            guard let date = col.compactMap({ $0 }).first else { continue }
            let m = f.string(from: date)
            if m != last { out.append((i, m)); last = m }
        }
        return out
    }

    private var peak: Double { max(1, days.map(\.tokens).max() ?? 1) }

    private func color(for tokens: Double) -> Color {
        guard tokens > 0 else { return TerminalTheme.grid.opacity(0.45) }
        // Log scale: 2億 and 16億 both get distinct buckets instead of all dim.
        let ratio = min(1, max(0, log2(1 + tokens) / log2(1 + peak)))
        let level = min(4, max(1, Int(ratio * 4.5) + 1))
        switch level {
        case 1: return Color(red: 0.72, green: 0.82, blue: 0.94)
        case 2: return Color(red: 0.42, green: 0.62, blue: 0.90)
        case 3: return Color(red: 0.16, green: 0.38, blue: 0.82)
        default: return Color(red: 0.05, green: 0.20, blue: 0.58)
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("TOKEN ACTIVITY")
                    .font(.system(size: 11, weight: .semibold, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
                Spacer()
                if let h = hovered {
                    Text("\(h.label) · \(formatTokens(h.tokens)) tokens")
                        .font(.system(size: 10, design: .monospaced))
                        .foregroundStyle(TerminalTheme.cyan)
                }
            }

            GeometryReader { geo in
                let fitted = min(maxCell, max(13, (geo.size.width - 24 - CGFloat(columns.count - 1) * gap) / CGFloat(max(1, columns.count))))
                VStack(alignment: .leading, spacing: 4) {
                    ZStack(alignment: .topLeading) {
                        HStack(alignment: .top, spacing: gap) {
                            ForEach(Array(columns.enumerated()), id: \.offset) { _, col in
                                VStack(spacing: gap) {
                                    ForEach(Array(col.enumerated()), id: \.offset) { _, date in
                                        cellView(date, size: fitted)
                                    }
                                }
                            }
                        }
                        ForEach(monthLabels, id: \.index) { m in
                            Text(m.label)
                                .font(.system(size: 9, design: .monospaced))
                                .foregroundStyle(TerminalTheme.dim)
                                .offset(x: CGFloat(m.index) * (fitted + gap), y: -12)
                        }
                    }
                    .frame(height: 7 * fitted + 6 * gap + 12, alignment: .top)
                    .padding(.top, 12)

                    HStack(spacing: 4) {
                        Text("less").font(.system(size: 9, design: .monospaced)).foregroundStyle(TerminalTheme.dim)
                        ForEach([0.0, 0.25, 0.5, 0.75, 1.0], id: \.self) { level in
                            RoundedRectangle(cornerRadius: 2)
                                .fill(color(for: level > 0 ? peak * level : 0))
                                .frame(width: 10, height: 10)
                        }
                        Text("more").font(.system(size: 9, design: .monospaced)).foregroundStyle(TerminalTheme.dim)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .frame(height: 7 * maxCell + 6 * gap + 44)
        }
        .padding(16)
        .background(TerminalTheme.panel)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func key(for date: Date?) -> String {
        guard let date else { return "" }
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: date)
    }

    @ViewBuilder
    private func cellView(_ date: Date?, size: CGFloat) -> some View {
        let tokens = tokensByDay[key(for: date)] ?? 0
        RoundedRectangle(cornerRadius: 2.5)
            .fill(color(for: tokens))
            .frame(width: size, height: size)
            .help(date.map { "\(formatDay($0)): \(formatTokens(tokens)) tokens" } ?? "")
            .onHover { entering in
                guard let date else { return }
                hovered = entering ? HoverInfo(label: formatDay(date), tokens: tokens) : nil
            }
    }

    private struct HoverInfo { let label: String; let tokens: Double }

    private func formatDay(_ d: Date) -> String {
        let f = DateFormatter(); f.dateFormat = "yyyy年M月d日"
        return f.string(from: d)
    }

    private func formatTokens(_ n: Double) -> String {
        if n >= 1e8 { return String(format: "%.1f億", n / 1e8) }
        if n >= 1e4 { return String(format: "%.1f萬", n / 1e4) }
        return String(format: "%.0f", n)
    }
}

// Codex-style stats strip: cumulative / peak / longest task / streaks.
struct ActivityStatsStrip: View {
    let summary: CostSummary

    var body: some View {
        HStack(spacing: 0) {
            stat(formatTokens(summary.cumulativeTokens), "累積 Token 數")
            divider
            stat(formatTokens(summary.peakDayTokens), "單日最高 Token 數")
            divider
            stat(formatDuration(summary.longestTaskMinutes), "最長任務時間")
            divider
            stat("\(summary.longestStreak) 天", "最長連續紀錄")
            divider
            stat("\(summary.currentStreak) 天", "目前連續紀錄")
        }
        .padding(.vertical, 14)
        .background(TerminalTheme.panel)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private var divider: some View {
        Rectangle().fill(TerminalTheme.grid).frame(width: 1, height: 32)
    }

    private func stat(_ value: String, _ label: String) -> some View {
        VStack(spacing: 4) {
            Text(value)
                .font(.system(size: 16, weight: .semibold, design: .monospaced))
                .foregroundStyle(TerminalTheme.primary)
            Text(label)
                .font(.system(size: 10, design: .monospaced))
                .foregroundStyle(TerminalTheme.dim)
        }
        .frame(maxWidth: .infinity)
    }

    private func formatTokens(_ n: Double) -> String {
        if n >= 1e8 { return String(format: "%.1f億", n / 1e8) }
        if n >= 1e4 { return String(format: "%.1f萬", n / 1e4) }
        return String(format: "%.0f", n)
    }

    private func formatDuration(_ minutes: Double) -> String {
        let h = Int(minutes) / 60
        let m = Int(minutes) % 60
        if h > 0 { return "\(h)小時\(m)分" }
        return "\(m)分"
    }
}
