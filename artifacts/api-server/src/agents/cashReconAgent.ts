import { BaseAgent } from "./base.js";
import { db } from "@workspace/db";
import { issuesTable, financialsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export class CashReconAgent extends BaseAgent {
  constructor() {
    super("cash_recon_agent", "Cash Flow Reconciliation Agent");
  }

  async run(companyId: string, companyName: string, period: string) {
    await this.log({
      companyId, companyName, period,
      action: "started",
      message: `Reconciling cash accounts and bank statements for ${companyName}`,
      severity: "info",
    });

    await this.sleep(800);

    const financials = await db.select().from(financialsTable)
      .where(and(eq(financialsTable.companyId, companyId), eq(financialsTable.period, period)));

    if (!financials.length) {
      await this.log({ companyId, companyName, period, action: "error", message: "No financial data for cash reconciliation", severity: "error" });
      return { success: false };
    }

    const f = financials[0];
    const cash = parseFloat(f.cash);
    const beginningCash = parseFloat(f.beginningCash);
    const endingCash = parseFloat(f.endingCash);
    const netCashFlow = parseFloat(f.netCashFlow);

    // Verify beginning + net flow = ending
    const expectedEnding = beginningCash + netCashFlow;
    const reconciled = Math.abs(expectedEnding - endingCash) < 1000;

    await this.log({
      companyId, companyName, period,
      action: "cash_reconciliation",
      message: `Beginning Cash: $${Math.round(beginningCash).toLocaleString()} + Net Flow: $${Math.round(netCashFlow).toLocaleString()} = Expected Ending: $${Math.round(expectedEnding).toLocaleString()} | GL Balance: $${Math.round(endingCash).toLocaleString()} | ${reconciled ? "RECONCILED ✓" : "DIFFERENCE ✗"}`,
      severity: reconciled ? "success" : "warning",
    });

    if (!reconciled) {
      const diff = Math.abs(expectedEnding - endingCash);
      await db.insert(issuesTable).values({
        companyId, type: "unreconciled",
        description: `Cash reconciliation difference of $${Math.round(diff).toLocaleString()} between GL balance and computed ending cash. Investigate outstanding deposits/disbursements.`,
        severity: diff > 100000 ? "critical" : "high", agentName: this.name, status: "open",
        estimatedAmount: String(diff),
      }).onConflictDoNothing();
    }

    // Check for unusual cash movements
    const cashFlowRatio = Math.abs(netCashFlow) / cash;
    if (cashFlowRatio > 0.5) {
      await this.log({
        companyId, companyName, period,
        action: "unusual_movement",
        message: `⚠️ Large cash movement detected: Net cash flow is ${(cashFlowRatio * 100).toFixed(0)}% of ending cash balance`,
        severity: "warning",
      });
    }

    await this.log({
      companyId, companyName, period,
      action: "completed",
      message: `Cash reconciliation complete. Current cash position: $${Math.round(cash).toLocaleString()}. ${reconciled ? "All accounts reconciled." : "Reconciliation differences found."}`,
      severity: reconciled ? "success" : "warning",
    });

    return { success: true, reconciled, cashPosition: cash };
  }
}
