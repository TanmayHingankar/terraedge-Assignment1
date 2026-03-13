import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { agentLogsTable } from "@workspace/db";
import { desc, eq, and } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

const router: IRouter = Router();

const AGENT_DEFINITIONS = [
  { name: "orchestrator_agent", displayName: "Orchestrator Agent", description: "Master controller - coordinates all agents and manages workflow state" },
  { name: "trial_balance_agent", displayName: "Trial Balance Validator", description: "Validates debits = credits, flags miscategorized accounts" },
  { name: "variance_agent", displayName: "Variance Analysis Agent", description: "Compares actual vs budget, identifies material variances >10% or >$50K" },
  { name: "accrual_agent", displayName: "Accrual Verification Agent", description: "Reviews accrued expenses, flags missing or incorrect accruals" },
  { name: "revenue_agent", displayName: "Revenue Recognition Agent", description: "Validates revenue recognition per ASC 606 compliance" },
  { name: "expense_agent", displayName: "Expense Categorization Agent", description: "Reviews GL accounts, reclassifies miscategorized expenses" },
  { name: "cash_recon_agent", displayName: "Cash Flow Reconciliation Agent", description: "Reconciles cash accounts to bank statements" },
  { name: "intercompany_agent", displayName: "Intercompany Elimination Agent", description: "Identifies and validates intercompany transactions for elimination" },
  { name: "consolidation_agent", displayName: "Consolidation Agent", description: "Aggregates data from all 8 portfolio companies per GAAP rules" },
  { name: "reporting_agent", displayName: "Reporting & Communication Agent", description: "Generates executive dashboards and automated email updates" },
];

router.get("/status", async (_req, res) => {
  const recentLogs = await db.select().from(agentLogsTable)
    .orderBy(desc(agentLogsTable.timestamp))
    .limit(200);

  const agentStatuses = AGENT_DEFINITIONS.map(agent => {
    const agentLogs = recentLogs.filter(l => l.agentName === agent.name);
    const recentLog = agentLogs[0];
    const isRunning = recentLog && (new Date().getTime() - recentLog.timestamp.getTime()) < 30000 && recentLog.action === "started";
    const tasksCompleted = agentLogs.filter(l => l.action === "completed").length;
    const tasksPending = agentLogs.filter(l => l.action === "started").length - tasksCompleted;

    return {
      name: agent.name,
      displayName: agent.displayName,
      status: isRunning ? "running" : (tasksCompleted > 0 ? "completed" : "idle"),
      currentCompany: isRunning && recentLog?.companyName ? recentLog.companyName : undefined,
      tasksCompleted,
      tasksPending: Math.max(0, tasksPending),
      lastRun: recentLog?.timestamp?.toISOString(),
      description: agent.description,
    };
  });

  res.json(agentStatuses);
});

router.get("/logs", async (req, res) => {
  const limit = parseInt(req.query.limit as string) || 50;
  const companyId = req.query.companyId as string;
  const agentName = req.query.agentName as string;
  const severity = req.query.severity as string;

  const conditions: SQL[] = [];
  if (companyId) conditions.push(eq(agentLogsTable.companyId, companyId));
  if (agentName) conditions.push(eq(agentLogsTable.agentName, agentName));
  if (severity) conditions.push(eq(agentLogsTable.severity, severity));

  const logs = await db.select().from(agentLogsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(agentLogsTable.timestamp))
    .limit(limit);

  res.json(logs.map(l => ({
    id: String(l.id),
    agentName: l.agentName,
    agentDisplayName: l.agentDisplayName,
    companyId: l.companyId || undefined,
    companyName: l.companyName || undefined,
    period: l.period || undefined,
    action: l.action,
    message: l.message,
    severity: l.severity,
    payload: l.payload || undefined,
    timestamp: l.timestamp.toISOString(),
  })));
});

export default router;
