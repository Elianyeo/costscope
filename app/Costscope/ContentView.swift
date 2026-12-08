import SwiftUI
import UniformTypeIdentifiers

@MainActor
final class CostViewModel: ObservableObject {
    @Published var summary: CostSummary?
    @Published var source: Source = .auto
    @Published var isScanning = false
    @Published var errorMessage: String?
    @Published var sinceEnabled = false
    @Published var sinceDate = Calendar.current.date(byAdding: .month, value: -1, to: Date()) ?? Date()

    func scan() {
        isScanning = true
        errorMessage = nil
        // Scanning is local file I/O; ~260 files complete in well under a second.
        let since = sinceEnabled ? sinceDate : nil
        let result = LogScanner.scan(source: source, since: since)
        let pricing = Pricing.loadCustomTable()
        summary = Analyzer.summarize(
            result.records,
            pricing: pricing,
            sessionCount: result.sessionCount,
            detectedSources: result.detectedSources
        )
        isScanning = false
    }
}

struct ContentView: View {
    @StateObject private var vm = CostViewModel()
    @State private var showShare = false

    var body: some View {
        TerminalWindow {
            VStack(alignment: .leading, spacing: 0) {
                commandLine
                Divider().background(TerminalTheme.grid)
                controls
                Divider().background(TerminalTheme.grid)

                if vm.isScanning {
                    scanningView
                } else if let error = vm.errorMessage {
                    errorView(error)
                } else if let s = vm.summary {
                    dashboard(s)
                } else {
                    emptyView
                }
            }
        }
        .onAppear { vm.scan() }
        .onChange(of: vm.source) { _ in vm.scan() }
        .onChange(of: vm.sinceEnabled) { _ in vm.scan() }
        .onChange(of: vm.sinceDate) { newValue in
            if vm.sinceEnabled { vm.scan() }
        }
        .sheet(isPresented: $showShare) {
            if let s = vm.summary {
                ShareCardView(summary: s)
            }
        }
    }

    // MARK: - Window chrome

    private var commandLine: some View {
        HStack(spacing: 8) {
            SWTypewriterText(
                texts: ["$ costscope --local", "$ costscope scan", "$ costscope report"],
                gradient: TerminalTheme.accentGradient
            )
            .font(.system(size: 14, weight: .semibold, design: .monospaced))
            Spacer()
            Text("zero network · local only")
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(TerminalTheme.dim)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 14)
    }

    private var controls: some View {
        HStack(spacing: 16) {
            Picker("", selection: $vm.source) {
                ForEach(Source.allCases) { source in
                    Text(source.rawValue).tag(source)
                }
            }
            .pickerStyle(.menu)
            .frame(width: 150)

            Toggle("Since", isOn: $vm.sinceEnabled)
                .font(.system(size: 12, design: .monospaced))
                .foregroundStyle(TerminalTheme.secondary)
            if vm.sinceEnabled {
                DatePicker("", selection: $vm.sinceDate, displayedComponents: .date)
                    .labelsHidden()
                    .frame(width: 120)
            }

            Spacer()

            Button {
                vm.scan()
            } label: {
                Label("Scan", systemImage: "arrow.triangle.2.circlepath")
            }
            .buttonStyle(.bordered)

            Button {
                showShare = true
            } label: {
                Label("Share", systemImage: "square.and.arrow.up")
            }
            .buttonStyle(.borderedProminent)
            .disabled(vm.summary == nil)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
    }

    // MARK: - Dashboard

    private func dashboard(_ s: CostSummary) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                kpiGrid(s)
                ActivityStatsStrip(summary: s)
                TokenHeatmapView(days: s.byDay)
                tokenBars(s)
                breakdown(s)
                footer(s)
            }
            .padding(20)
        }
    }

    private func kpiGrid(_ s: CostSummary) -> some View {
        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible()), GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
            SWKPICard(
                title: "TOTAL SPEND",
                value: formatMoney(s.totalCost),
                icon: "dollarsign.circle.fill",
                tint: TerminalTheme.green
            )
            SWKPICard(
                title: "REQUESTS",
                value: formatCount(Double(s.requests)),
                icon: "bolt.fill",
                tint: TerminalTheme.cyan
            )
            SWKPICard(
                title: "CACHE HIT",
                value: String(format: "%.1f%%", s.cacheHitRate * 100),
                icon: "bandwidth.connected",
                tint: TerminalTheme.blue
            )
            SWKPICard(
                title: "SESSIONS",
                value: formatCount(Double(s.sessionCount)),
                icon: "bubble.left.and.bubble.right",
                tint: TerminalTheme.purple
            )
        }
    }

    private func tokenBars(_ s: CostSummary) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("TOKEN DISTRIBUTION")
                .font(.system(size: 11, weight: .semibold, design: .monospaced))
                .foregroundStyle(TerminalTheme.dim)

            tokenRow("input", s.input, TerminalTheme.cyan, maxToken(s))
            tokenRow("cache write", s.cacheWrite, TerminalTheme.amber, maxToken(s))
            tokenRow("cache read", s.cacheRead, TerminalTheme.green, maxToken(s))
            tokenRow("output", s.output, TerminalTheme.purple, maxToken(s))
        }
        .padding(16)
        .background(TerminalTheme.panel)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func tokenRow(_ label: String, _ value: Double, _ color: Color, _ ceiling: Double) -> some View {
        HStack(spacing: 12) {
            Text(label)
                .font(.system(size: 12, design: .monospaced))
                .foregroundStyle(TerminalTheme.secondary)
                .frame(width: 84, alignment: .leading)
            Text(formatTokens(value) + " tok")
                .font(.system(size: 12, weight: .medium, design: .monospaced))
                .foregroundStyle(TerminalTheme.primary)
                .frame(width: 88, alignment: .trailing)
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(TerminalTheme.grid)
                    Capsule()
                        .fill(color)
                        .frame(width: max(4, geo.size.width * CGFloat(value / ceiling)))
                }
            }
            .frame(height: 10)
        }
    }

    private func maxToken(_ s: CostSummary) -> Double {
        max(1, s.cacheRead, s.cacheWrite, s.input, s.output)
    }

    private func dailyChart(_ s: CostSummary) -> some View {
        let points: [SWBarChart<String>.DataPoint] = s.byDay.suffix(30).map {
            SWBarChart<String>.DataPoint(date: $0.date, value: $0.cost, category: "USD")
        }
        return SWBarChart(
            dataPoints: points,
            colorMapping: ["USD": TerminalTheme.green],
            visibleDays: 30,
            chartHeight: 180,
            title: "DAILY SPEND"
        )
        .padding(16)
        .background(TerminalTheme.panel)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func breakdown(_ s: CostSummary) -> some View {
        HStack(alignment: .top, spacing: 16) {
            VStack(alignment: .leading, spacing: 8) {
                Text("BY MODEL")
                    .font(.system(size: 11, weight: .semibold, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
                ForEach(Array(s.byModel.prefix(6))) { bucket in
                    breakdownRow(bucket.key, formatMoney(bucket.cost), Double(bucket.requests))
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            VStack(alignment: .leading, spacing: 8) {
                Text("TOP PROJECTS")
                    .font(.system(size: 11, weight: .semibold, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
                ForEach(Array(s.byProject.prefix(6))) { bucket in
                    breakdownRow(bucket.key, formatMoney(bucket.cost), bucket.cost)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(16)
        .background(TerminalTheme.panel)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func breakdownRow(_ key: String, _ amount: String, _ metric: Double) -> some View {
        HStack(spacing: 8) {
            Text(key)
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(TerminalTheme.secondary)
                .lineLimit(1)
                .truncationMode(.middle)
            Spacer(minLength: 4)
            Text(amount)
                .font(.system(size: 11, weight: .medium, design: .monospaced))
                .foregroundStyle(TerminalTheme.green)
        }
    }

    private func footer(_ s: CostSummary) -> some View {
        HStack {
            let detected = s.detectedSources.isEmpty ? "no sources detected" : s.detectedSources.joined(separator: " · ")
            Text("sources: \(detected) · \(s.sessionCount) sessions · all data stayed on this machine")
                .font(.system(size: 11, design: .monospaced))
                .foregroundStyle(TerminalTheme.dim)
            Spacer()
            if !s.unpricedModels.isEmpty {
                Text("! no price: \(s.unpricedModels.prefix(2).joined(separator: ", "))")
                    .font(.system(size: 11, design: .monospaced))
                    .foregroundStyle(TerminalTheme.amber)
            }
        }
        .padding(.top, 4)
    }

    // MARK: - States

    private var scanningView: some View {
        VStack(spacing: 12) {
            ProgressView().progressViewStyle(.circular)
            Text("scanning local transcripts…")
                .font(.system(size: 12, design: .monospaced))
                .foregroundStyle(TerminalTheme.dim)
        }
        .frame(maxWidth: .infinity, minHeight: 300)
    }

    private var emptyView: some View {
        VStack(spacing: 8) {
            Image(systemName: "terminal")
                .font(.largeTitle)
                .foregroundStyle(TerminalTheme.dim)
            Text("no billable requests found")
                .font(.system(size: 12, design: .monospaced))
                .foregroundStyle(TerminalTheme.secondary)
        }
        .frame(maxWidth: .infinity, minHeight: 300)
    }

    private func errorView(_ error: String) -> some View {
        VStack(spacing: 8) {
            Image(systemName: "exclamationmark.triangle")
                .font(.title)
                .foregroundStyle(TerminalTheme.amber)
            Text(error)
                .font(.system(size: 12, design: .monospaced))
                .foregroundStyle(TerminalTheme.secondary)
        }
        .frame(maxWidth: .infinity, minHeight: 300)
    }

    // MARK: - Formatting

    private func formatMoney(_ n: Double) -> String {
        let f = NumberFormatter()
        f.numberStyle = .currency
        f.currencyCode = "USD"
        f.maximumFractionDigits = 2
        f.minimumFractionDigits = 2
        return f.string(from: NSNumber(value: n)) ?? "$0.00"
    }

    private func formatCount(_ n: Double) -> String {
        if n >= 1_000_000 { return String(format: "%.1fM", n / 1e6) }
        if n >= 1_000 { return String(format: "%.1fK", n / 1e3) }
        return String(format: "%.0f", n)
    }

    private func formatTokens(_ n: Double) -> String {
        if n >= 1e9 { return String(format: "%.2fB", n / 1e9) }
        if n >= 1e6 { return String(format: "%.1fM", n / 1e6) }
        if n >= 1e3 { return String(format: "%.1fK", n / 1e3) }
        return String(format: "%.0f", n)
    }
}
