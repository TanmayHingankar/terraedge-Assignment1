import { BaseAgent } from "./base.js";
import { db } from "@workspace/db";
import { issuesTable, financialsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export class AccrualAgent extends BaseAgent {
  constructor() {
    super("accrual_agent", "Accrual Verification Agent");
  }

  async run(companyId: string, companyName: string, period: string) {
    await this.log({
      companyId, companyName, period,
      action: "started",
      message: `Reviewing accruals and deferred expenses for ${companyName}`,
      severity: "info",
    });

    await this.sleep(900);

    const financials = await db.select().from(financialsTable)
      .where(and(eq(financialsTable.companyId, companyId), eq(financialsTable.period, period)));

    if (!financials.length) {
      await this.log({ companyId, companyName, period, action: "error", message: "No financial data for accrual review", severity: "error" });
      return { success: false };
    }

    const f = financials[0];
    const revenue = parseFloat(f.revenue);
    const accrued = parseFloat(f.accruedExpenses);
    const issues: string[] = [];

    // Check payroll accrual (should be ~8-12% of revenue)
    const expectedPayrollAccrual = revenue * 0.08;
    if (accrued < expectedPayrollAccrual * 0.5) {
      const missingAmount = expectedPayrollAccrual - accrued;
      issues.push("payroll");
      await db.insert(issuesTable).values({
        companyId, type: "missing_accrual",
        description: `Potential missing payroll accrual. Expected ~$${Math.round(expectedPayrollAccrual).toLocaleString()}, booked $${Math.round(accrued).toLocaleString()}. Estimated shortfall: $${Math.round(missingAmount).toLocaleString()}`,
        severity: "high", agentName: this.name, status: "open",
        estimatedAmount: String(missingAmount),
      }).onConflictDoNothing();
      await this.log({
        companyId, companyName, period,
        action: "missing_accrual",
        message: `⚠️ Missing payroll accrual detected. Expected ~$${Math.round(expectedPayrollAccrual).toLocaleString()}, found $${Math.round(accrued).toLocaleString()}`,
        severity: "warning",
      });
    }

    // Check deferred revenue amortization
    const deferredRev = parseFloat(f.deferredRevenue);
    if (deferredRev > revenue * 2) {
      issues.push("deferred_revenue");
      await db.insert(issuesTable).values({
        companyId, type: "missing_accrual",
        description: `Deferred revenue ($${Math.round(deferredRev).toLocaleString()}) significantly exceeds monthly revenue. Review amortization schedule for proper timing.`,
        severity: "medium", agentName: this.name, status: "open",
        estimatedAmount: String(deferredRev * 0.1),
      }).onConflictDoNothing();
    }

    await this.log({
      companyId, companyName, period,
      action: "completed",
      message: `Accrual verification complete. ${issues.length} issue(s) flagged. Accrued expenses: $${Math.round(accrued).toLocaleString()}`,
      severity: issues.length > 0 ? "warning" : "success",
    });

    return { success: true, issueCount: issues.length };
  }
}
