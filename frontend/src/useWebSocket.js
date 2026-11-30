import { useEffect, useRef, useState, useCallback } from "react"

const WS_URL = "wss://agentic-browser-dv2x.onrender.com/ws"

export function useWebSocket(onMessage) {
  const [status, setStatus] = useState("idle")
  const wsRef = useRef(null)

  // Connect on mount, disconnect on unmount
  useEffect(() => {
    setStatus("connecting")
    const ws = new WebSocket(WS_URL)
    wsRef.current = ws

    ws.onopen = () => {
      setStatus("connected")
    }

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data)
      onMessage(message)
    }

    ws.onerror = () => {
      setStatus("error")
    }

    ws.onclose = () => {
      setStatus("idle")
    }

    return () => {
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
    ws.close()
  }
    }
  }, []) // runs once on mount

  const sendMessage = useCallback((payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload))
    }
  }, [])

  return { status, sendMessage }
}