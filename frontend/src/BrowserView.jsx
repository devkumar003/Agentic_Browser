export default function BrowserView({ screenshot, currentUrl, agentStatus }) {
  const isRunning = agentStatus === "running"

  return (
    <main
      className="flex-1 flex flex-col min-w-0"
      style={{ background: "#080d18" }}
    >
      {/* ── Neon progress bar ── */}
      <div className="h-[3px] w-full shrink-0 overflow-hidden"
           style={{ background: "#0d1424" }}>
        {isRunning && (
          <div
            className="h-full w-1/3 animate-progress-sweep glow-emerald"
            style={{ background: "linear-gradient(90deg, transparent, #10b981, transparent)" }}
          />
        )}
      </div>

      {/* ── URL bar ── */}
      <div
        className="flex items-center gap-3 px-4 py-2 shrink-0 border-b"
        style={{ background: "#0d1117", borderColor: "#1a2332" }}
      >
        {/* Status dot */}
        <div className="relative flex items-center justify-center w-3 h-3 shrink-0">
          <div className={`w-2 h-2 rounded-full transition-colors duration-500
            ${isRunning ? "bg-emerald-400" : "bg-zinc-600"}`}
          />
          {isRunning && (
            <div className="absolute w-3 h-3 rounded-full bg-emerald-400 opacity-40 animate-ping" />
          )}
        </div>

        {/* URL pill */}
        <div
          className="flex-1 rounded-full px-4 py-1.5 text-xs font-mono truncate
                     flex items-center gap-1 border"
          style={{
            background: "#111827",
            borderColor: isRunning ? "#10b98133" : "#1f2937",
            color: isRunning ? "#6ee7b7" : "#4b5563",
            transition: "border-color 0.5s, color 0.5s",
          }}
        >
          <span className="truncate">{currentUrl || "about:blank"}</span>
          {isRunning && (
            <span className="animate-blink text-emerald-400 shrink-0">▋</span>
          )}
        </div>
      </div>

      {/* ── Screenshot / waiting state ── */}
      <div className="flex-1 overflow-auto flex items-start justify-center p-6">
        {screenshot ? (
          <img
            src={`data:image/png;base64,${screenshot}`}
            alt="Browser view"
            className="rounded-lg w-full max-w-5xl"
            style={{
              border: "1px solid #1a2332",
              boxShadow: "0 0 40px rgba(0,0,0,0.6)",
            }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mb-4"
              style={{
                background: "#0d1424",
                border: "1px solid #1a2332",
                boxShadow: "0 0 30px rgba(16,185,129,0.05)",
              }}
            >
              <span className="text-3xl">🌐</span>
            </div>
            <p className="text-xs font-mono" style={{ color: "#2d4a3e" }}>
              AWAITING CONNECTION
            </p>
          </div>
        )}
      </div>
    </main>
  )
}