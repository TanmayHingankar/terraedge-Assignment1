import { BaseAgent } from "./base.js";
import { db } from "@workspace/db";
import { trialBalancesTable, issuesTable, workflowsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export class TrialBalanceAgent extends BaseAgent {
  constructor() {
    super("trial_balance_agent", "Trial Balance Validator");
  }

  async run(companyId: string, companyName: string, period: string) {
    await this.log({
      companyId, companyName, period,
      action: "started",
      message: `Starting trial balance validation for ${companyName}`,
      severity: "info",
    });

    await this.sleep(800);

    const entries = await db.select().from(trialBalancesTable)
      .where(and(eq(trialBalancesTable.companyId, companyId), eq(trialBalancesTable.period, period)));

    if (!entries.length) {
      await this.log({ companyId, companyName, period, action: "error", message: "No trial balance data found", severity: "error" });
      return { success: false, issues: [] };
    }

    const totalDebits = entries.reduce((sum, e) => sum + parseFloat(e.debit), 0);
    const totalCredits = entries.reduce((sum, e) => sum + parseFloat(e.credit), 0);
    const balanced = Math.abs(totalDebits - totalCredits) < 0.01;
    const issues: { type: string; description: string; severity: string; amount: number }[] = [];

    await this.log({
      companyId, companyName, period,
      action: "validated_balance",
      message: `Debits: $${totalDebits.toLocaleString()} | Credits: $${totalCredits.toLocaleString()} | ${balanced ? "BALANCED ✓" : "IMBALANCED ✗"}`,
      severity: balanced ? "success" : "error",
    });

    // Check for miscategorized expenses
    const revenueInCogs = entries.filter(e => e.accountCode.startsWith("5") && parseFloat(e.debit) > 50000 && e.accountName.toLowerCase().includes("marketing"));
    for (const entry of revenueInCogs) {
      const amount = parseFloat(entry.debit);
      issues.push({ type: "miscategorized", description: `${entry.accountName} possibly miscategorized in COGS (Account ${entry.accountCode})`, severity: "medium", amount });
      await db.insert(issuesTable).values({
        companyId, type: "miscategorized",
        description: `${entry.accountName} ($${amount.toLocaleString()}) appears miscategorized in COGS account ${entry.accountCode}`,
        severity: "medium", agentName: this.name, status: "open",
        estimatedAmount: String(amount),
      }).onConflictDoNothing();
    }

    // Check for suspicious zero balances in expense accounts
    const zeroExpenses = entries.filter(e =>
      e.accountType === "Operating Expense" &&
      parseFloat(e.debit) === 0 &&
      !e.accountName.includes("Amortization") &&
      !e.accountName.includes("Depreciation")
    );
    if (zeroExpenses.length > 0) {
      const names = zeroExpenses.slice(0, 3).map(e => e.accountName).join(", ");
      issues.push({ type: "missing_accrual", description: `Zero balance detected in: ${names}`, severity: "high", amount: 0 });
      await db.insert(issuesTable).values({
        companyId, type: "missing_accrual",
        description: `Zero expense balance detected for ${period} in: ${names} - possible missing accruals`,
        severity: "high", agentName: this.name, status: "open",
        estimatedAmount: "0",
      }).onConflictDoNothing();
    }

    await this.log({
      companyId, companyName, period,
      action: "completed",
      message: `Trial balance validation complete. Found ${issues.length} issue(s). ${entries.length} accounts reviewed.`,
      severity: issues.length > 0 ? "warning" : "success",
    });

    return { success: balanced, balanced, totalDebits, totalCredits, issueCount: issues.length };
  }
}
