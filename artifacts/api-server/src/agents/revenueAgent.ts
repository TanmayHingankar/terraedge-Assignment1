import { BaseAgent } from "./base.js";
import { db } from "@workspace/db";
import { issuesTable, financialsTable, companiesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export class RevenueAgent extends BaseAgent {
  constructor() {
    super("revenue_agent", "Revenue Recognition Agent");
  }

  async run(companyId: string, companyName: string, period: string) {
    await this.log({
      companyId, companyName, period,
      action: "started",
      message: `Validating revenue recognition (ASC 606) for ${companyName}`,
      severity: "info",
    });

    await this.sleep(700);

    const company = await db.select().from(companiesTable).where(eq(companiesTable.id, companyId)).limit(1);
    const financials = await db.select().from(financialsTable)
      .where(and(eq(financialsTable.companyId, companyId), eq(financialsTable.period, period)));

    if (!financials.length || !company.length) {
      await this.log({ companyId, companyName, period, action: "error", message: "Missing data for revenue recognition check", severity: "error" });
      return { success: false };
    }

    const f = financials[0];
    const c = company[0];
    const revenue = parseFloat(f.revenue);
    const deferred = parseFloat(f.deferredRevenue);
    const issues: string[] = [];

    // SaaS companies: check deferred revenue ratio
    if (c.industry === "SaaS" && deferred > 0) {
      const expectedMonthlyRecognition = deferred / 12;
      const revenueRatio = revenue / (revenue + deferred);
      if (revenueRatio > 0.15) {
        await this.log({
          companyId, companyName, period,
          action: "rev_rec_check",
          message: `Revenue recognition ratio: ${(revenueRatio * 100).toFixed(1)}% recognized vs deferred. ASC 606 ratable recognition within acceptable range.`,
          severity: "info",
        });
      } else {
        issues.push("deferred_timing");
        await db.insert(issuesTable).values({
          companyId, type: "revenue_timing",
          description: `Potential revenue timing issue: recognition rate appears low relative to deferred balance. Expected monthly recognition ~$${Math.round(expectedMonthlyRecognition).toLocaleString()}`,
          severity: "medium", agentName: this.name, status: "open",
          estimatedAmount: String(expectedMonthlyRecognition),
        }).onConflictDoNothing();
      }
    }

    // Check if revenue spike vs budget is plausible
    const budgetRevenue = parseFloat(f.budgetRevenue);
    if (budgetRevenue > 0 && revenue > budgetRevenue * 1.25) {
      issues.push("revenue_spike");
      await db.insert(issuesTable).values({
        companyId, type: "revenue_timing",
        description: `Revenue is ${((revenue / budgetRevenue - 1) * 100).toFixed(0)}% above budget. Verify no revenue pull-forward from future periods or contract acceleration.`,
        severity: "high", agentName: this.name, status: "open",
        estimatedAmount: String(revenue - budgetRevenue),
      }).onConflictDoNothing();
      await this.log({
        companyId, companyName, period,
        action: "revenue_timing_issue",
        message: `⚠️ Revenue ${((revenue / budgetRevenue - 1) * 100).toFixed(0)}% above budget - investigating potential pull-forward`,
        severity: "warning",
      });
    }

    await this.log({
      companyId, companyName, period,
      action: "completed",
      message: `Revenue recognition validation complete. ${issues.length} concern(s). Revenue: $${Math.round(revenue).toLocaleString()}`,
      severity: issues.length > 0 ? "warning" : "success",
    });

    return { success: true, issueCount: issues.length };
  }
}
