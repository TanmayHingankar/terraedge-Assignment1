import { createServer } from "http";
import app from "./app.js";
import { WebSocketServer, setWebSocketServer } from "./websocket.js";
import { AgentOrchestrator } from "./agents/orchestrator.js";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error("PORT environment variable is required but was not provided.");
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const httpServer = createServer(app);
const wss = new WebSocketServer(httpServer);
setWebSocketServer(wss);

const orchestrator = AgentOrchestrator.getInstance();
orchestrator.setWebSocketServer(wss);
orchestrator.startScheduler();

httpServer.listen(port, () => {
  console.log(`[Server] Listening on port ${port}`);
  console.log(`[Server] WebSocket available at /ws`);
  console.log(`[Server] Apex Capital Partners Close Orchestration System started`);
});
