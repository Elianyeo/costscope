import SwiftUI
import AppKit

// Privacy-safe share card: aggregates only, no paths / projects / session IDs.
struct ShareCardView: View {
    let summary: CostSummary
    @Environment(\.dismiss) private var dismiss
    @State private var exported = false

    var body: some View {
        VStack(spacing: 16) {
            HStack {
                Text("SHARE CARD · aggregates only")
                    .font(.system(size: 12, weight: .semibold, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
                Spacer()
                Button("Done") { dismiss() }
                    .keyboardShortcut(.escape)
            }

            shareCard
                .frame(width: 600, height: 315)
                .background(TerminalTheme.background)
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .overlay(
                    RoundedRectangle(cornerRadius: 12)
                        .stroke(TerminalTheme.grid, lineWidth: 1)
                )

            HStack {
                Text("no project names, paths or session IDs are included")
                    .font(.system(size: 11, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
                Spacer()
                Button {
                    exportPNG()
                } label: {
                    Label(exported ? "Saved to Desktop" : "Export PNG", systemImage: "square.and.arrow.down")
                }
                .buttonStyle(.borderedProminent)
            }
        }
        .padding(20)
        .frame(width: 660)
        .background(TerminalTheme.background)
        .preferredColorScheme(.dark)
    }

    private var shareCard: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 6) {
                Circle().fill(TerminalTheme.red).frame(width: 8, height: 8)
                Circle().fill(TerminalTheme.amber).frame(width: 8, height: 8)
                Circle().fill(TerminalTheme.green).frame(width: 8, height: 8)
                Text("costscope --share").font(.system(size: 10, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
                Spacer()
            }
            .padding(.horizontal, 16)
            .frame(height: 28)
            .background(TerminalTheme.panel)

            VStack(alignment: .leading, spacing: 10) {
                Text("TOTAL SPEND")
                    .font(.system(size: 10, weight: .semibold, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
                Text(formatMoney(summary.totalCost))
                    .font(.system(size: 38, weight: .bold, design: .monospaced))
                    .foregroundStyle(TerminalTheme.accentGradient)

                HStack(spacing: 24) {
                    stat("$req", formatCount(Double(summary.requests)))
                    stat("sessions", formatCount(Double(summary.sessionCount)))
                    stat("cache hit", String(format: "%.1f%%", summary.cacheHitRate * 100))
                    stat("days", String(summary.byDay.count))
                }

                if let top = summary.byModel.first {
                    Text("top model: \(top.key)")
                        .font(.system(size: 10, design: .monospaced))
                        .foregroundStyle(TerminalTheme.secondary)
                }

                Spacer()
                Text("aggregate numbers only · no paths, projects or session ids")
                    .font(.system(size: 9, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
                Text("all data stayed on this machine · npx costscope")
                    .font(.system(size: 9, design: .monospaced))
                    .foregroundStyle(TerminalTheme.dim)
            }
            .padding(16)
        }
    }

    private func stat(_ label: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label)
                .font(.system(size: 9, design: .monospaced))
                .foregroundStyle(TerminalTheme.dim)
            Text(value)
                .font(.system(size: 14, weight: .semibold, design: .monospaced))
                .foregroundStyle(TerminalTheme.primary)
        }
    }

    private func exportPNG() {
        let renderer = ImageRenderer(content: shareCard.frame(width: 1200, height: 630))
        renderer.scale = 2
        guard let image = renderer.cgImage,
              let tiff = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])
        else { return }
        let desktop = FileManager.default.urls(for: .desktopDirectory, in: .userDomainMask).first
            ?? FileManager.default.homeDirectoryForCurrentUser
        let url = desktop.appendingPathComponent("costscope-share.png")
        try? tiff.write(to: url)
        exported = true
    }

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
}
