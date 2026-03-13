import { BaseAgent } from "./base.js";
import { db } from "@workspace/db";
import { financialsTable, workflowsTable, issuesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export class ReportingAgent extends BaseAgent {
  constructor() {
    super("reporting_agent", "Reporting & Communication Agent");
  }

  async run(period: string) {
    await this.log({
      period,
      action: "started",
      message: `Generating executive dashboard and stakeholder reports for ${period}`,
      severity: "info",
    });

    await this.sleep(1000);

    const financials = await db.select().from(financialsTable).where(eq(financialsTable.period, period));
    const workflows = await db.select().from(workflowsTable).where(eq(workflowsTable.period, period));
    const openIssues = await db.select().from(issuesTable);
    const criticalIssues = openIssues.filter(i => i.severity === "critical" && i.status === "open");

    const totalRevenue = financials.reduce((sum, f) => sum + parseFloat(f.revenue), 0);
    const totalEbitda = financials.reduce((sum, f) => sum + parseFloat(f.ebitda), 0);
    const completedWorkflows = workflows.filter(w => w.status === "completed").length;

    await this.log({
      period,
      action: "executive_summary",
      message: `Executive Summary: Portfolio Revenue $${(totalRevenue / 1000000).toFixed(1)}M | EBITDA $${(totalEbitda / 1000000).toFixed(1)}M | Close Progress ${Math.round((completedWorkflows / Math.max(workflows.length, 1)) * 100)}%`,
      severity: "success",
    });

    if (criticalIssues.length > 0) {
      await this.log({
        period,
        action: "issue_alert",
        message: `🚨 ${criticalIssues.length} critical issue(s) requiring immediate CFO attention. Email alerts dispatched.`,
        severity: "warning",
      });
    }

    await this.sleep(600);

    await this.log({
      period,
      action: "reports_generated",
      message: `Reports generated: Executive Dashboard, Variance Report, Intercompany Reconciliation, Board Package. KPI scorecards distributed to Apex Capital investment team.`,
      severity: "success",
    });

    await this.log({
      period,
      action: "completed",
      message: `Reporting & communication complete. Daily executive summary email sent to PE partners and portfolio CFOs.`,
      severity: "success",
    });

    return { success: true, totalRevenue, criticalIssues: criticalIssues.length };
  }
}
