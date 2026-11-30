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

export default function CommandPanel({ task, setTask, steps, agentStatus, wsStatus, isRunning, onRun }) {
  const isDone  = agentStatus === "done"
  const isError = agentStatus === "error"
  const canRun  = wsStatus === "connected" && !isRunning

  return (
    <div style={{
      width: 280, minWidth: 280,
      borderRight: "1px solid #e2e8f0",
      display: "flex", flexDirection: "column",
      background: "#f8fafc",
    }}>

      {/* Task card */}
      <div style={{ margin: "14px 14px 0" }}>
        <div style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 14, padding: 14,
          boxShadow: "0 1px 4px #0000000a",
          position: "relative", overflow: "hidden",
        }}>
          {/* Top violet accent line */}
          <div style={{
            position: "absolute", top: 0, left: "15%", right: "15%",
            height: 2, borderRadius: "0 0 4px 4px",
            background: "linear-gradient(90deg,transparent,#7c3aed,transparent)",
          }} />
          <div style={{ fontSize: 8, letterSpacing: ".2em", color: "#7c3aed", marginBottom: 8, marginTop: 4 }}>
            ▸ TASK
          </div>
          <textarea
            className="task-input"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            disabled={isRunning}
            placeholder="go to flipkart, search earbuds under ₹500…"
            rows={3}
            style={{
              width: "100%", background: "transparent",
              border: "none", outline: "none", resize: "none",
              fontSize: 12, color: "#0f172a", lineHeight: 1.7,
              fontFamily: "'Courier New', monospace",
              marginBottom: task.trim() ? 8 : 0,
              opacity: isRunning ? .6 : 1,
            }}
          />
          {/* Keyword chips */}
          {task.trim() && (
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
              {task.trim().split(/[\s,]+/).filter(w => w.length > 3).slice(0, 5).map((word, i) => (
                <span key={i} style={{
                  fontSize: 9, background: "#ede9fe", color: "#7c3aed",
                  padding: "2px 8px", borderRadius: 10, border: "1px solid #c4b5fd",
                }}>
                  {word}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Run button */}
      <div style={{ margin: "10px 14px 0" }}>
        <button
          onClick={onRun}
          disabled={!canRun}
          style={{
            width: "100%", border: "none", borderRadius: 12, padding: "11px 0",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            cursor: canRun ? "pointer" : "not-allowed",
            background: canRun ? "#7c3aed" : "#e2e8f0",
            color: canRun ? "#ffffff" : "#94a3b8",
            fontFamily: "'Courier New', monospace",
            fontSize: 12, fontWeight: 700, letterSpacing: ".08em",
            boxShadow: canRun ? "0 4px 14px #7c3aed40" : "none",
            transition: "all .2s",
          }}
        >
          {isRunning ? <><Spinner /> running…</> : "▶ run task"}
        </button>
      </div>

      {/* Divider */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "16px 14px 10px" }}>
        <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
        <span style={{ fontSize: 8, color: "#94a3b8", letterSpacing: ".15em" }}>TIMELINE</span>
        <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
      </div>

      {/* Timeline */}
      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "0 14px" }}>
        {steps.length === 0 ? (
          <p style={{ fontSize: 11, color: "#94a3b8", marginTop: 8 }}>no steps yet.</p>
        ) : (
          <div style={{ position: "relative", paddingLeft: 24 }}>
            {/* Track line */}
            <div style={{
              position: "absolute", left: 7, top: 8, bottom: 0,
              width: 1,
              background: "linear-gradient(180deg,#c4b5fd,#ede9fe,transparent)",
            }} />

            {steps.map((step, i) => {
              const isLatest = i === steps.length - 1
              const hasError = !!step?.error
              const icon     = ACTION_ICONS[step?.action] ?? "⚙️"
              const detail   = step?.url ?? step?.text ?? step?.selector ?? step?.key ?? step?.description ?? ""
              const dotColor = hasError ? "#dc2626" : isLatest ? "#7c3aed" : "#c4b5fd"

              return (
                <div key={i} className="anim-fadeup" style={{ position: "relative", marginBottom: isLatest ? 0 : 16 }}>

                  {/* Dot */}
                  {isLatest ? (
                    <div style={{
                      position: "absolute", left: -20, top: 4,
                      width: 14, height: 14, borderRadius: "50%",
                      background: hasError ? "#dc2626" : "#7c3aed",
                      boxShadow: `0 0 10px ${hasError ? "#dc262666" : "#7c3aed66"}`,
                    }}>
                      <div className="anim-ripple" style={{
                        position: "absolute", inset: 0, borderRadius: "50%",
                        background: hasError ? "#dc2626" : "#7c3aed",
                      }} />
                    </div>
                  ) : (
                    <div style={{
                      position: "absolute", left: -17, top: 5,
                      width: 8, height: 8, borderRadius: "50%",
                      background: hasError ? "#fee2e2" : "#ede9fe",
                      border: `1px solid ${dotColor}`,
                    }} />
                  )}

                  {/* Content */}
                  {isLatest ? (
                    <div style={{
                      background: hasError ? "#fff1f2" : "#ffffff",
                      border: `1px solid ${hasError ? "#fca5a5" : "#c4b5fd"}`,
                      borderRadius: 10, padding: "9px 11px",
                      boxShadow: hasError
                        ? "0 0 16px #dc262618"
                        : "0 0 16px #7c3aed18, 0 2px 6px #0000000a",
                    }}>
                      <div style={{
                        fontSize: 11, fontWeight: 700,
                        color: hasError ? "#dc2626" : "#7c3aed",
                        marginBottom: 3,
                      }}>
                        {icon} {step?.action}{hasError ? " · failed" : " · now"}
                      </div>
                      {detail && (
                        <div style={{ fontSize: 10, color: hasError ? "#ef4444" : "#6d28d9", marginBottom: hasError ? 0 : 7 }}>
                          {detail}
                        </div>
                      )}
                      {!hasError && (
                        <div style={{ height: 2, background: "#ede9fe", borderRadius: 2, overflow: "hidden", position: "relative" }}>
                          <div className="anim-sweep" style={{
                            position: "absolute", top: 0, height: "100%", width: "35%",
                            background: "#7c3aed",
                            boxShadow: "0 0 6px #7c3aed",
                          }} />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div style={{
                        fontSize: 11, fontWeight: 600,
                        color: hasError ? "#dc2626" : "#475569",
                        marginBottom: 2,
                      }}>
                        {icon} {step?.action}{hasError ? " · failed" : ""}
                      </div>
                      {detail && (
                        <div style={{ fontSize: 10, color: hasError ? "#ef4444" : "#94a3b8" }}>
                          {detail}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Done / error banner */}
      {(isDone || isError) && (
        <div style={{
          margin: "8px 14px",
          padding: "9px 12px", borderRadius: 10,
          background: isDone ? "#f0fdf4" : "#fff1f2",
          border: `1px solid ${isDone ? "#86efac" : "#fca5a5"}`,
        }}>
          <span style={{ fontSize: 11, color: isDone ? "#059669" : "#dc2626", fontWeight: 700 }}>
            {isDone ? "✓ task complete" : "✗ agent error — check logs"}
          </span>
        </div>
      )}

      {/* Bottom next-task bar */}
      <div style={{ padding: "10px 14px 14px", borderTop: "1px solid #e2e8f0", flexShrink: 0 }}>
        <div style={{
          background: "#ffffff", border: "1px solid #e2e8f0",
          borderRadius: 24, padding: "7px 14px",
          display: "flex", alignItems: "center", gap: 8,
          boxShadow: "0 1px 3px #0000000a",
        }}>
          <span style={{ fontSize: 11, color: "#7c3aed" }}>▸</span>
          <span style={{ fontSize: 11, color: "#cbd5e1", flex: 1 }}>next task…</span>
          <span className="anim-blink" style={{ fontSize: 11, color: "#c4b5fd" }}>|</span>
        </div>
      </div>

    </div>
  )
}

function Spinner() {
  return (
    <svg className="anim-spin" style={{ width: 12, height: 12 }} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity=".25" />
      <path d="M12 3a9 9 0 019 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}