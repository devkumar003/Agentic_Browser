export default function BrowserHero({ screenshot, currentUrl, isRunning, steps }) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, background: "#f1f5f9" }}>

      {/* Progress bar */}
      <div style={{ height: 3, background: "#e2e8f0", overflow: "hidden", position: "relative", flexShrink: 0 }}>
        {isRunning && (
          <div className="anim-sweep" style={{
            position: "absolute", top: 0, height: "100%", width: "40%",
            background: "linear-gradient(90deg,transparent,#7c3aed,#a78bfa,transparent)",
            boxShadow: "0 0 12px #7c3aed66",
          }} />
        )}
      </div>

      {/* URL bar */}
      <div style={{
        padding: "8px 14px",
        borderBottom: "1px solid #e2e8f0",
        display: "flex", alignItems: "center", gap: 10,
        background: "#ffffff", flexShrink: 0,
        boxShadow: "0 1px 3px #0000000a",
      }}>
        {/* Status dot */}
        <div style={{ position: "relative", width: 10, height: 10, flexShrink: 0 }}>
          <div className={isRunning ? "anim-pulse" : ""} style={{
            position: "absolute", inset: 2, borderRadius: "50%",
            background: isRunning ? "#7c3aed" : "#cbd5e1",
            boxShadow: isRunning ? "0 0 6px #7c3aed66" : "none",
            transition: "all .3s",
          }} />
          {isRunning && (
            <div className="anim-ripple" style={{
              position: "absolute", inset: 0, borderRadius: "50%", background: "#7c3aed",
            }} />
          )}
        </div>

        {/* Pill URL */}
        <div style={{
          flex: 1, background: "#f8fafc",
          border: `1px solid ${isRunning ? "#c4b5fd" : "#e2e8f0"}`,
          borderRadius: 30, padding: "5px 16px",
          display: "flex", alignItems: "center", gap: 6,
          boxShadow: isRunning ? "0 0 10px #7c3aed15" : "none",
          transition: "border-color .3s, box-shadow .3s",
        }}>
          <span style={{
            fontSize: 11, color: isRunning ? "#6d28d9" : "#94a3b8",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1,
            transition: "color .3s",
          }}>
            {currentUrl || "about:blank"}
          </span>
          {isRunning && (
            <span className="anim-blink" style={{ fontSize: 11, color: "#7c3aed", flexShrink: 0 }}>▋</span>
          )}
        </div>

        {/* Step counter */}
        <span style={{
          fontSize: 9, color: "#7c3aed",
          background: "#ede9fe", border: "1px solid #c4b5fd",
          borderRadius: 20, padding: "3px 10px", flexShrink: 0,
        }}>
          {steps.length} / 20
        </span>
      </div>

      {/* Screenshot hero */}
      <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
        {screenshot ? (
          <>
            <img
              src={`data:image/png;base64,${screenshot}`}
              alt="Browser view"
              style={{
                position: "absolute", inset: 0,
                width: "100%", height: "100%",
                objectFit: "cover", objectPosition: "top",
              }}
            />
            {/* LIVE badge */}
            <div style={{
              position: "absolute", top: 10, right: 10,
              background: "rgba(255,255,255,0.92)",
              border: "1px solid #c4b5fd",
              borderRadius: 8, padding: "5px 10px",
              display: "flex", alignItems: "center", gap: 6,
              boxShadow: "0 2px 8px #0000001a",
            }}>
              <div className={isRunning ? "anim-pulse" : ""} style={{
                width: 6, height: 6, borderRadius: "50%",
                background: isRunning ? "#7c3aed" : "#94a3b8",
                boxShadow: isRunning ? "0 0 6px #7c3aed" : "none",
              }} />
              <span style={{ fontSize: 9, color: "#7c3aed", fontWeight: 700, letterSpacing: ".08em" }}>
                {isRunning ? "LIVE" : "PAUSED"}
              </span>
            </div>
          </>
        ) : (
          /* Empty state */
          <div style={{
            position: "absolute", inset: 0,
            display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", gap: 14,
          }}>
            <div style={{ position: "relative", width: 56, height: 56 }}>
              <div className="anim-pulse" style={{
                position: "absolute", inset: 8, borderRadius: "50%",
                background: "#7c3aed", boxShadow: "0 0 20px #7c3aed66",
              }} />
              <div className="anim-orbit" style={{
                position: "absolute", inset: 0,
                display: "flex", alignItems: "center", justifyContent: "flex-start",
              }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#fff", boxShadow: "0 0 6px #7c3aed" }} />
              </div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#7c3aed", letterSpacing: ".15em", marginBottom: 6, fontWeight: 700 }}>
                AWAITING TASK
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8" }}>
                type an instruction and hit run
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}