import { useEffect, useRef, useState, useCallback } from "react"

const WS_URL = import.meta.env.VITE_WS_URL

export function useWebSocket(onMessage) {
  const [status, setStatus] = useState("idle")
  const wsRef = useRef(null)
  const onMessageRef = useRef(onMessage)

  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  useEffect(() => {
    if (!WS_URL) {
      console.error("VITE_WS_URL is not configured")
      setStatus("error")
      return
    }

    setStatus("connecting")

    const ws = new WebSocket(WS_URL)
    wsRef.current = ws

    ws.onopen = () => {
      setStatus("connected")
      console.log("WebSocket connected")
    }

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data)
        onMessageRef.current?.(message)
      } catch (error) {
        console.error("Invalid WebSocket message:", error)
      }
    }

    ws.onerror = (error) => {
      console.error("WebSocket error:", error)
      setStatus("error")
    }

    ws.onclose = () => {
      setStatus("idle")
      console.log("WebSocket disconnected")
    }

    return () => {
      ws.close()
      if (wsRef.current === ws) {
        wsRef.current = null
      }
    }
  }, [])

  const sendMessage = useCallback((payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload))
    } else {
      console.error("WebSocket is not connected")
    }
  }, [])

  return { status, sendMessage }
}
