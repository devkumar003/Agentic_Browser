import { useState, useCallback } from "react"
import { useWebSocket } from "./useWebSocket"
import CommandPanel from "./CommandPanel"
import BrowserHero from "./BrowserHero"

export default function App() {
  const [screenshot, setScreenshot]   = useState(null)
  const [currentUrl, setCurrentUrl]   = useState("")
  const [steps, setSteps]             = useState([])
  const [agentStatus, setAgentStatus] = useState("idle")
  const [task, setTask]               = useState("")

  const handleMessage = useCallback((message) => {
    if (message.type === "screenshot") {
      setScreenshot(message.data)
    }
    if (message.type === "step") {
      setScreenshot(message.screenshot)
      if (message.action?.url) setCurrentUrl(message.action.url)
      setSteps((prev) => [...prev, message.action])
    }
    if (message.type === "done") {
      setAgentStatus("done")
    }
    if (message.type === "error") {
      setAgentStatus("error")
      console.error("Agent error:", message.data)
    }
  }, [])

  const { status, sendMessage } = useWebSocket(handleMessage)

  const handleRun = () => {
    if (!task.trim()) return
    setSteps([])
    setAgentStatus("running")
    sendMessage({ type: "task", instruction: task })
  }

  const handleStop = () => {
    sendMessage({ type: "stop" })
    setAgentStatus("idle")
  }

  const isRunning = agentStatus === "running"

  return (
    <div style={{
      background: "#f8fafc",
      height: "100vh",
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      fontFamily: "'Courier New', monospace",
    }}>
      <Navbar
        status={status}
        agentStatus={agentStatus}
        steps={steps}
        onStop={handleStop}
        isRunning={isRunning}
      />
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <CommandPanel
          task={task}
          setTask={setTask}
          steps={steps}
          agentStatus={agentStatus}
          wsStatus={status}
          isRunning={isRunning}
          onRun={handleRun}
        />
        <BrowserHero
          screenshot={screenshot}
          currentUrl={currentUrl}
          isRunning={isRunning}
          steps={steps}
        />
      </div>
    </div>
  )
}

function Navbar({ status, agentStatus, steps, onStop, isRunning }) {
  const isDone  = agentStatus === "done"
  const isError = agentStatus === "error"

  const statusLabel =
    isRunning         ? "running"    :
    isDone            ? "complete"   :
    isError           ? "error"      :
    status === "connected"  ? "connected"  :
    status === "connecting" ? "connecting" :
    "idle"

  const accent = isRunning ? "#7c3aed" : isDone ? "#059669" : isError ? "#dc2626" :
    status === "connected" ? "#7c3aed" : status === "connecting" ? "#d97706" : "#94a3b8"

  return (
    <div style={{
      background: "#ffffff",
      borderBottom: "1px solid #e2e8f0",
      padding: "10px 20px",
      display: "flex",
      alignItems: "center",
      gap: 14,
      flexShrink: 0,
      boxShadow: "0 1px 3px #0000000a",
    }}>

      {/* Orb logo */}
      <div style={{ position: "relative", width: 30, height: 30, flexShrink: 0 }}>
        <div className="anim-pulse" style={{
          position: "absolute", inset: 5, borderRadius: "50%",
          background: "#7c3aed",
          boxShadow: "0 0 14px #7c3aed66",
        }} />
        <div className="anim-orbit" style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "flex-start",
        }}>
          <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#fff", boxShadow: "0 0 4px #fff" }} />
        </div>
      </div>

      <div>
        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".2em", color: "#0f172a" }}>
          Agentic Browser
        </div>
        <div style={{ fontSize: 9, color: "#94a3b8", letterSpacing: ".1em", marginTop: 1 }}>
          autonomous web agent
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* Step ring */}
      <div style={{ position: "relative", width: 36, height: 36, flexShrink: 0 }}>
        <svg width="36" height="36" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="2.5" />
          <circle cx="18" cy="18" r="14" fill="none" stroke={accent}
            strokeWidth="2.5"
            strokeDasharray={`${Math.min(steps.length * 8.8, 88)} 88`}
            strokeDashoffset="22"
            strokeLinecap="round"
            transform="rotate(-90 18 18)"
          />
        </svg>
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 10, color: accent, fontWeight: 700,
        }}>
          {steps.length}
        </div>
      </div>

      {/* Status pill */}
      <div style={{
        display: "flex", alignItems: "center", gap: 7,
        background: `${accent}15`,
        border: `1px solid ${accent}40`,
        borderRadius: 20, padding: "5px 12px",
      }}>
        <div style={{ position: "relative", width: 8, height: 8, flexShrink: 0 }}>
          <div className={isRunning ? "anim-pulse" : ""} style={{
            position: "absolute", inset: 0, borderRadius: "50%", background: accent,
          }} />
          {isRunning && (
            <div className="anim-ripple" style={{
              position: "absolute", inset: 0, borderRadius: "50%", background: accent,
            }} />
          )}
        </div>
        <span style={{ fontSize: 10, color: accent, letterSpacing: ".04em" }}>{statusLabel}</span>
      </div>

      {/* Stop */}
      {isRunning && (
        <div onClick={onStop} style={{
          background: "#fee2e2", border: "1px solid #fca5a5",
          borderRadius: 10, padding: "6px 14px", cursor: "pointer",
        }}>
          <span style={{ fontSize: 11, color: "#dc2626", fontWeight: 700 }}>■ stop</span>
        </div>
      )}
    </div>
  )
}