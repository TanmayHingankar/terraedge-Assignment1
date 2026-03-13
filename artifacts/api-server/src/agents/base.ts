import { db } from "@workspace/db";
import { agentLogsTable } from "@workspace/db";
import OpenAI from "openai";
import type { WebSocketServer } from "../websocket.js";

export type AgentSeverity = "info" | "warning" | "error" | "success";

export interface AgentLogEntry {
  agentName: string;
  agentDisplayName: string;
  companyId?: string;
  companyName?: string;
  period?: string;
  action: string;
  message: string;
  severity: AgentSeverity;
  payload?: Record<string, unknown>;
}

export interface AgentRunResult {
  success: boolean;
  output?: Record<string, unknown>;
  issues?: Array<{ type: string; description: string; severity: string; amount?: number }>;
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "",
});

export class BaseAgent {
  protected name: string;
  protected displayName: string;
  protected description: string;
  protected wss?: WebSocketServer;
  protected openai = openai;

  constructor(name: string, displayName: string, description = "") {
    this.name = name;
    this.displayName = displayName;
    this.description = description;
  }

  setWebSocketServer(wss: WebSocketServer) {
    this.wss = wss;
  }

  protected async log(entry: Omit<AgentLogEntry, "agentName" | "agentDisplayName">) {
    const fullEntry = {
      ...entry,
      agentName: this.name,
      agentDisplayName: this.displayName,
    };

    await db.insert(agentLogsTable).values({
      agentName: fullEntry.agentName,
      agentDisplayName: fullEntry.agentDisplayName,
      companyId: fullEntry.companyId,
      companyName: fullEntry.companyName,
      period: fullEntry.period,
      action: fullEntry.action,
      message: fullEntry.message,
      severity: fullEntry.severity,
      payload: fullEntry.payload,
    });

    if (this.wss) {
      this.wss.broadcast({
        type: "agent_update",
        agentName: this.name,
        agentDisplayName: this.displayName,
        companyId: fullEntry.companyId,
        companyName: fullEntry.companyName,
        action: fullEntry.action,
        message: fullEntry.message,
        severity: fullEntry.severity,
        timestamp: new Date().toISOString(),
      });
    }

    console.log(`[${this.displayName}] ${fullEntry.message}`);
  }

  protected async analyzeWithAI(
    systemPrompt: string,
    userMessage: string,
    fallback: string
  ): Promise<string> {
    if (!process.env.OPENAI_API_KEY) {
      return fallback;
    }
    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        max_tokens: 300,
        temperature: 0.3,
      });
      return response.choices[0]?.message?.content?.trim() || fallback;
    } catch {
      return fallback;
    }
  }

  protected async sleep(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
