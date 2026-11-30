import { useState } from "react"

const ACTION_ICONS = {
  navigate:   "🌐",
  click:      "🖱️",
  type:       "⌨️",
  press:      "↵",
  scroll:     "↕️",
  wait:       "⏳",
  screenshot: "📸",
  extract:    "📋",
}

export default function Sidebar({ status, agentStatus, steps, onRun, onStop }) {
  const [task, setTask] = useState("")
  const isRunning = agentStatus === "running"
  const isDone    = agentStatus === "done"
  const isError   = agentStatus === "error"

  const handleRun = () => {
    if (!task.trim()) return
    onRun(task)
  }

  return (
    <aside
      className="w-80 min-w-80 flex flex-col h-screen border-r"
      style={{ background: "#0d1117", borderColor: "#1a2332" }}
    >

      {/* ── Header ── */}
      <div
        className="px-4 py-4 shrink-0 border-b bg-grid relative overflow-hidden"
        style={{ borderColor: "#1a2332" }}
      >
        {/* Emerald left accent */}
        <div
          className="absolute left-0 top-0 bottom-0 w-[3px] glow-emerald"
          style={{ background: "#10b981" }}
        />
        <div className="pl-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold tracking-[0.3em] text-emerald-400">
              Agentic Browser
            </span>
            <span
              className="text-[10px] px-1.5 py-0.5 rounded font-mono"
              style={{ background: "#0a1628", color: "#1d4ed8", border: "1px solid #1e3a5f" }}
            >
              v1
            </span>
          </div>
          <p className="text-[11px] mt-0.5 font-mono" style={{ color: "#2d4a6e" }}>
            AI browser agent
          </p>
        </div>
      </div>

      {/* ── Task input ── */}
      <div
        className="px-4 py-4 shrink-0 border-b"
        style={{ borderColor: "#1a2332" }}
      >
        <label className="block text-[10px] font-mono tracking-widest mb-2"
               style={{ color: "#2d4a6e" }}>
          TASK
        </label>
        <textarea
          className="w-full text-sm rounded-lg px-3 py-2.5 resize-none
                     outline-none font-mono placeholder:text-[#1f3347]
                     transition-all duration-300"
          style={{
            background: "#080d18",
            border: `1px solid ${isRunning ? "#10b98133" : "#1a2332"}`,
            color: "#c9d1d9",
            boxShadow: isRunning ? "0 0 12px rgba(16,185,129,0.08)" : "none",
          }}
          rows={3}
          placeholder="go to flipkart, search earbuds under ₹500..."
          value={task}
          onChange={(e) => setTask(e.target.value)}
          disabled={isRunning}
        />

        <div className="flex gap-2 mt-2.5">
          <button
            onClick={handleRun}
            disabled={status !== "connected" || isRunning}
            className="flex-1 flex items-center justify-center gap-2
                       text-sm font-mono font-medium py-2 rounded-lg
                       transition-all duration-200"
            style={
              status !== "connected" || isRunning
                ? { background: "#111827", color: "#374151", cursor: "not-allowed" }
                : {
                    background: "linear-gradient(135deg, #059669, #10b981)",
                    color: "#fff",
                    boxShadow: "0 0 16px rgba(16,185,129,0.3)",
                  }
            }
          >
            {isRunning ? <><Spinner /> running…</> : "▶ run task"}
          </button>

          {isRunning && (
            <button
              onClick={onStop}
              className="px-3 py-2 rounded-lg text-sm font-mono font-medium
                         transition-all duration-200"
              style={{
                background: "#1a0a0a",
                color: "#ef4444",
                border: "1px solid #7f1d1d",
                boxShadow: "0 0 12px rgba(239,68,68,0.15)",
              }}
            >
              ■ stop
            </button>
          )}
        </div>
      </div>

      {/* ── Status ── */}
      <div
        className="px-4 py-2.5 shrink-0 border-b"
        style={{ borderColor: "#1a2332" }}
      >
        <StatusBadge wsStatus={status} agentStatus={agentStatus} />
      </div>

      {/* ── Step log ── */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        <p className="text-[10px] font-mono tracking-widest mb-3 transition-colors duration-700"
           style={{ color: isDone ? "#3b82f6" : isError ? "#ef4444" : "#2d4a6e" }}>
          STEPS {steps.length > 0 && `(${steps.length})`} {isDone && "✓"}
        </p>
        <StepLog steps={steps} />
      </div>

    </aside>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────────

function Spinner() {
  return (
    <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10"
              stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor"
            d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  )
}

function StatusBadge({ wsStatus, agentStatus }) {
  const display =
    agentStatus === "running" ? { label: "agent running", color: "#10b981", pulse: true  } :
    agentStatus === "done"    ? { label: "task complete", color: "#3b82f6", pulse: false } :
    agentStatus === "error"   ? { label: "agent error",   color: "#ef4444", pulse: false } :
    wsStatus === "connected"  ? { label: "connected",     color: "#10b981", pulse: false } :
    wsStatus === "connecting" ? { label: "connecting",    color: "#f59e0b", pulse: true  } :
    wsStatus === "error"      ? { label: "ws error",      color: "#ef4444", pulse: false } :
                                { label: "idle",          color: "#374151", pulse: false }

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex items-center justify-center w-3 h-3">
        <div className="w-1.5 h-1.5 rounded-full"
             style={{ background: display.color }} />
        {display.pulse && (
          <div className="absolute w-3 h-3 rounded-full animate-ping opacity-40"
               style={{ background: display.color }} />
        )}
      </div>
      <span className="text-[11px] font-mono" style={{ color: "#4b6a8a" }}>
        {display.label}
      </span>
    </div>
  )
}

function StepLog({ steps }) {
  if (steps.length === 0) {
    return (
      <p className="text-[11px] font-mono" style={{ color: "#1a2d3d" }}>
        no steps yet.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      {steps.map((step, i) => {
        const isLatest = i === steps.length - 1
        const hasError = !!step?.error
        const icon     = ACTION_ICONS[step?.action] ?? "⚙️"
        const label    = step?.action ?? "unknown"
        const detail   =
          step?.url         ??
          step?.text        ??
          step?.selector    ??
          step?.key         ??
          step?.label       ??
          step?.description ??
          ""

        return (
          <div
            key={i}
            className="rounded-lg px-3 py-2 border-l-2 transition-all duration-300"
            style={{
              background: hasError ? "#130808" : "#080d18",
              borderLeftColor: hasError
                ? "#ef4444"
                : isLatest
                ? "#10b981"
                : "#1a2332",
              opacity: isLatest || hasError ? 1 : 0.45,
              boxShadow: isLatest && !hasError
                ? "0 0 12px rgba(16,185,129,0.08)"
                : hasError
                ? "0 0 12px rgba(239,68,68,0.08)"
                : "none",
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="text-sm leading-none">{icon}</span>
              <span
                className="text-[11px] font-mono font-medium"
                style={{ color: hasError ? "#ef4444" : isLatest ? "#10b981" : "#4b6a8a" }}
              >
                {label}
              </span>
            </div>
            {detail && (
              <p className="text-[10px] font-mono mt-1 truncate"
                 style={{ color: "#2d4a6e" }}>
                {detail}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}