import { BaseAgent } from "./base.js";
import { db } from "@workspace/db";
import { issuesTable, trialBalancesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export class ExpenseAgent extends BaseAgent {
  constructor() {
    super("expense_agent", "Expense Categorization Agent");
  }

  async run(companyId: string, companyName: string, period: string) {
    await this.log({
      companyId, companyName, period,
      action: "started",
      message: `Reviewing expense GL categorizations for ${companyName}`,
      severity: "info",
    });

    await this.sleep(600);

    const entries = await db.select().from(trialBalancesTable)
      .where(and(eq(trialBalancesTable.companyId, companyId), eq(trialBalancesTable.period, period)));

    const expenseEntries = entries.filter(e => e.accountType === "COGS" || e.accountType === "Operating Expense");
    let recategorizations = 0;

    for (const entry of expenseEntries) {
      const name = entry.accountName.toLowerCase();
      const amount = parseFloat(entry.debit);
      if (amount === 0) continue;

      // Marketing in COGS
      if (entry.accountType === "COGS" && (name.includes("marketing") || name.includes("advertising") || name.includes("brand"))) {
        recategorizations++;
        await db.insert(issuesTable).values({
          companyId, type: "miscategorized",
          description: `"${entry.accountName}" ($${amount.toLocaleString()}) categorized as COGS (account ${entry.accountCode}) but should be Marketing/SG&A`,
          severity: "medium", agentName: this.name, status: "open",
          estimatedAmount: String(amount),
        }).onConflictDoNothing();
        await this.log({
          companyId, companyName, period,
          action: "reclassification_needed",
          message: `Reclassify "${entry.accountName}" from COGS → Marketing Expense (account ${entry.accountCode})`,
          severity: "warning",
        });
      }

      // R&D in General Expenses
      if (entry.accountType === "Operating Expense" && (name.includes("research") || name.includes("development") || name.includes("r&d"))) {
        await this.log({
          companyId, companyName, period,
          action: "classification_review",
          message: `"${entry.accountName}" classified as OpEx - verify capitalization vs expensing policy compliance`,
          severity: "info",
        });
      }
    }

    await this.log({
      companyId, companyName, period,
      action: "completed",
      message: `Expense categorization review complete. ${recategorizations} reclassification(s) needed. ${expenseEntries.length} expense accounts reviewed.`,
      severity: recategorizations > 0 ? "warning" : "success",
    });

    return { success: true, recategorizations };
  }
}
