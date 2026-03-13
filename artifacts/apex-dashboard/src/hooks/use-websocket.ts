import { useState, useEffect, useRef } from 'react';
import type { AgentLog } from '@workspace/api-client-react';

interface WebSocketMessage {
  type: string;
  data: any;
}

export function useAgentWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const [liveLogs, setLiveLogs] = useState<AgentLog[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout>>();
  const delayRef = useRef(3000);

  useEffect(() => {
    let active = true;

    function connect() {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!active) { ws.close(); return; }
          setIsConnected(true);
          delayRef.current = 3000;
          console.log('[WebSocket] Connected to Agent Stream');
          if (reconnectRef.current) clearTimeout(reconnectRef.current);
        };

        ws.onmessage = (event) => {
          try {
            const msg: WebSocketMessage = JSON.parse(event.data);
            if (msg.type === 'agent_update') {
              const newLog = msg.data as AgentLog;
              setLiveLogs(prev => [newLog, ...prev].slice(0, 100));
            }
          } catch {}
        };

        ws.onclose = () => {
          if (!active) return;
          setIsConnected(false);
          reconnectRef.current = setTimeout(() => {
            delayRef.current = Math.min(delayRef.current * 1.5, 30000);
            connect();
          }, delayRef.current);
        };

        ws.onerror = () => { ws.close(); };
      } catch {
        if (active) {
          reconnectRef.current = setTimeout(connect, delayRef.current);
        }
      }
    }

    connect();

    return () => {
      active = false;
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  return {
    isConnected,
    liveLogs,
    clearLogs: () => setLiveLogs([])
  };
}
