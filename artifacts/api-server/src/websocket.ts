import { Server as SocketIOServer } from "socket.io";
import type { Server as HttpServer } from "http";

export class WebSocketServer {
  private io: SocketIOServer;

  constructor(httpServer: HttpServer) {
    this.io = new SocketIOServer(httpServer, {
      cors: { origin: "*", methods: ["GET", "POST"] },
      path: "/ws",
    });

    this.io.on("connection", (socket) => {
      console.log("[WebSocket] Client connected:", socket.id);
      socket.on("disconnect", () => {
        console.log("[WebSocket] Client disconnected:", socket.id);
      });
    });
  }

  broadcast(data: Record<string, unknown>) {
    this.io.emit("agent_update", data);
  }

  emit(event: string, data: Record<string, unknown>) {
    this.io.emit(event, data);
  }
}

let globalWss: WebSocketServer | null = null;

export function setWebSocketServer(wss: WebSocketServer) {
  globalWss = wss;
}

export function getWebSocketServer(): WebSocketServer | null {
  return globalWss;
}
