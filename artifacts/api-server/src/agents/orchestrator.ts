import { BaseAgent } from "./base.js";
import { db } from "@workspace/db";
import { workflowsTable, companiesTable, agentLogsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import cron from "node-cron";
import { TrialBalanceAgent } from "./trialBalanceAgent.js";
import { VarianceAgent } from "./varianceAgent.js";
import { AccrualAgent } from "./accrualAgent.js";
import { RevenueAgent } from "./revenueAgent.js";
import { ExpenseAgent } from "./expenseAgent.js";
import { CashReconAgent } from "./cashReconAgent.js";
import { IntercompanyAgent } from "./intercompanyAgent.js";
import { ConsolidationAgent } from "./consolidationAgent.js";
import { ReportingAgent } from "./reportingAgent.js";
import type { WebSocketServer } from "../websocket.js";

const WORKFLOW_STEPS = [
  "trial_balance_validation",
  "variance_analysis",
  "cash_reconciliation",
  "accrual_verification",
  "revenue_recognition",
  "expense_categorization",
  "intercompany_elimination",
  "consolidation",
  "reporting",
];

export class AgentOrchestrator extends BaseAgent {
  private static instance: AgentOrchestrator;
  private isRunning = false;

  private trialBalanceAgent = new TrialBalanceAgent();
  private varianceAgent = new VarianceAgent();
  private accrualAgent = new AccrualAgent();
  private revenueAgent = new RevenueAgent();
  private expenseAgent = new ExpenseAgent();
  private cashReconAgent = new CashReconAgent();
  private intercompanyAgent = new IntercompanyAgent();
  private consolidationAgent = new ConsolidationAgent();
  private reportingAgent = new ReportingAgent();

  constructor() {
    super("orchestrator_agent", "Orchestrator Agent");
  }

  static getInstance(): AgentOrchestrator {
    if (!AgentOrchestrator.instance) {
      AgentOrchestrator.instance = new AgentOrchestrator();
    }
    return AgentOrchestrator.instance;
  }

  setWebSocketServer(wss: WebSocketServer) {
    super.setWebSocketServer(wss);
    this.trialBalanceAgent.setWebSocketServer(wss);
    this.varianceAgent.setWebSocketServer(wss);
    this.accrualAgent.setWebSocketServer(wss);
    this.revenueAgent.setWebSocketServer(wss);
    this.expenseAgent.setWebSocketServer(wss);
    this.cashReconAgent.setWebSocketServer(wss);
    this.intercompanyAgent.setWebSocketServer(wss);
    this.consolidationAgent.setWebSocketServer(wss);
    this.reportingAgent.setWebSocketServer(wss);
  }

  startScheduler() {
    // Run daily at 9 AM
    cron.schedule("0 9 * * *", () => {
      console.log("[Scheduler] 9 AM trigger - initiating month-end close");
      this.runFullClose("2026-01");
    });

    // Run every 2 hours during close week - check for new data
    cron.schedule("0 */2 * * *", () => {
      console.log("[Scheduler] Periodic health check");
      this.healthCheck();
    });

    console.log("[Orchestrator] Scheduler started - daily 9AM close + hourly health checks");
  }

  async healthCheck() {
    const workflows = await db.select().from(workflowsTable).where(eq(workflowsTable.period, "2026-01"));
    const blocked = workflows.filter(w => w.status === "blocked" || w.status === "error");
    if (blocked.length > 0) {
      await this.log({
        action: "health_check",
        message: `Health check: ${blocked.length} workflow(s) blocked/errored. Escalating to human review.`,
        severity: "warning",
      });
    }
  }

  triggerClose(period: string, companyIds?: string[]) {
    if (this.isRunning) {
      console.log("[Orchestrator] Already running, skipping trigger");
      return;
    }
    this.runFullClose(period, companyIds).catch(console.error);
  }

  async runFullClose(period: string, companyIds?: string[]) {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      const allCompanies = await db.select().from(companiesTable);
      const companies = companyIds
        ? allCompanies.filter(c => companyIds.includes(c.id))
        : allCompanies;

      await this.log({
        period,
        action: "started",
        message: `🚀 Orchestrator initiating month-end close for ${companies.length} portfolio companies (${period})`,
        severity: "info",
      });

      // Initialize workflows
      for (const company of companies) {
        const existing = await db.select().from(workflowsTable)
          .where(and(eq(workflowsTable.companyId, company.id), eq(workflowsTable.period, period))).limit(1);

        if (!existing.length) {
          await db.insert(workflowsTable).values({
            companyId: company.id,
            companyName: company.name,
            period,
            status: "running",
            progress: "0",
            currentStep: "trial_balance_validation",
            completedSteps: [],
          });
        } else {
          await db.update(workflowsTable).set({
            status: "running",
            progress: "0",
            currentStep: "trial_balance_validation",
            completedSteps: [],
            updatedAt: new Date(),
          }).where(and(eq(workflowsTable.companyId, company.id), eq(workflowsTable.period, period)));
        }
      }

      // Phase 1: Parallel per-company agents
      await this.log({
        period,
        action: "phase_1",
        message: `Phase 1: Running Trial Balance, Variance Analysis, and Cash Reconciliation in parallel across ${companies.length} companies`,
        severity: "info",
      });

      await Promise.all(companies.map(async (company) => {
        try {
          await this.trialBalanceAgent.run(company.id, company.name, period);
          await this.updateWorkflowProgress(company.id, period, "trial_balance_validation", 20);

          await Promise.all([
            this.varianceAgent.run(company.id, company.name, period),
            this.cashReconAgent.run(company.id, company.name, period),
          ]);
          await this.updateWorkflowProgress(company.id, period, "cash_reconciliation", 40);
        } catch (err) {
          console.error(`Error in Phase 1 for ${company.name}:`, err);
          await this.updateWorkflowStatus(company.id, period, "error");
        }
      }));

      // Phase 2: Sequential per-company
      await this.log({
        period,
        action: "phase_2",
        message: "Phase 2: Sequential processing - Accrual Verification, Revenue Recognition, Expense Categorization",
        severity: "info",
      });

      for (const company of companies) {
        try {
          await this.accrualAgent.run(company.id, company.name, period);
          await this.updateWorkflowProgress(company.id, period, "accrual_verification", 55);

          await this.revenueAgent.run(company.id, company.name, period);
          await this.updateWorkflowProgress(company.id, period, "revenue_recognition", 70);

          await this.expenseAgent.run(company.id, company.name, period);
          await this.updateWorkflowProgress(company.id, period, "expense_categorization", 80);
        } catch (err) {
          console.error(`Error in Phase 2 for ${company.name}:`, err);
        }
      }

      // Phase 3: Cross-company intercompany elimination
      await this.log({
        period,
        action: "phase_3",
        message: "Phase 3: Cross-company intercompany elimination analysis",
        severity: "info",
      });
      await this.intercompanyAgent.run(period);
      for (const company of companies) {
        await this.updateWorkflowProgress(company.id, period, "intercompany_elimination", 88);
      }

      // Phase 4: Consolidation and Reporting
      await this.log({
        period,
        action: "phase_4",
        message: "Phase 4: Consolidation and final reporting",
        severity: "info",
      });
      await this.consolidationAgent.run(period);
      await this.reportingAgent.run(period);

      for (const company of companies) {
        await this.updateWorkflowProgress(company.id, period, "reporting", 100);
        await this.updateWorkflowStatus(company.id, period, "completed");
      }

      await this.log({
        period,
        action: "completed",
        message: `✅ Month-end close COMPLETE for all ${companies.length} portfolio companies. Executive summary dispatched to Apex Capital partners.`,
        severity: "success",
      });

    } catch (err) {
      console.error("[Orchestrator] Fatal error:", err);
      await this.log({
        period,
        action: "error",
        message: `Fatal orchestrator error: ${err instanceof Error ? err.message : "Unknown error"}`,
        severity: "error",
      });
    } finally {
      this.isRunning = false;
    }
  }

  private async updateWorkflowProgress(companyId: string, period: string, currentStep: string, progress: number) {
    const completedSteps = WORKFLOW_STEPS.slice(0, WORKFLOW_STEPS.indexOf(currentStep) + 1);
    await db.update(workflowsTable).set({
      currentStep,
      completedSteps,
      progress: String(progress),
      updatedAt: new Date(),
    }).where(and(eq(workflowsTable.companyId, companyId), eq(workflowsTable.period, period)));
  }

  private async updateWorkflowStatus(companyId: string, period: string, status: string) {
    await db.update(workflowsTable).set({
      status,
      updatedAt: new Date(),
    }).where(and(eq(workflowsTable.companyId, companyId), eq(workflowsTable.period, period)));
  }
}
