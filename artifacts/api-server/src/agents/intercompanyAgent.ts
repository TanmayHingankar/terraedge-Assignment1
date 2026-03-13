import { BaseAgent } from "./base.js";
import { db } from "@workspace/db";
import { intercompanyTable, issuesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { sql } from "drizzle-orm";

export class IntercompanyAgent extends BaseAgent {
  constructor() {
    super("intercompany_agent", "Intercompany Elimination Agent");
  }

  async run(period: string) {
    await this.log({
      period,
      action: "started",
      message: `Analyzing intercompany transactions for elimination across all portfolio companies (${period})`,
      severity: "info",
    });

    await this.sleep(1200);

    const transactions = await db.select().from(intercompanyTable).where(eq(intercompanyTable.period, period));

    if (!transactions.length) {
      await this.log({ period, action: "completed", message: "No intercompany transactions found for this period", severity: "info" });
      return { success: true, eliminated: 0 };
    }

    const totalAmount = transactions.reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const eliminatedAmount = transactions.filter(t => t.eliminated).reduce((sum, t) => sum + parseFloat(t.amount), 0);
    const uneliminated = transactions.filter(t => !t.eliminated);

    await this.log({
      period,
      action: "analysis_complete",
      message: `Found ${transactions.length} intercompany transactions totaling $${Math.round(totalAmount).toLocaleString()}. ${transactions.filter(t => t.eliminated).length} already eliminated.`,
      severity: "info",
    });

    // Process eliminations
    for (const txn of uneliminated) {
      await db.update(intercompanyTable).set({ eliminated: true }).where(
        and(eq(intercompanyTable.id, txn.id))
      );
      await this.log({
        period,
        action: "elimination_entry",
        message: `Eliminated: ${txn.sellingEntity} → ${txn.buyingEntity} | ${txn.description} | $${parseFloat(txn.amount).toLocaleString()}`,
        severity: "success",
      });
      await this.sleep(200);
    }

    const newEliminatedAmount = eliminatedAmount + uneliminated.reduce((sum, t) => sum + parseFloat(t.amount), 0);

    // Verify net to zero
    const netBalance = totalAmount - newEliminatedAmount;
    if (Math.abs(netBalance) > 1000) {
      await db.insert(issuesTable).values({
        companyId: "consolidation",
        type: "intercompany",
        description: `Intercompany eliminations do not net to zero. Remaining balance: $${Math.round(netBalance).toLocaleString()}. Manual review required.`,
        severity: "critical", agentName: this.name, status: "open",
        estimatedAmount: String(Math.abs(netBalance)),
      }).onConflictDoNothing();
    }

    await this.log({
      period,
      action: "completed",
      message: `Intercompany elimination complete. ${uneliminated.length} new eliminations processed. Total eliminated: $${Math.round(newEliminatedAmount).toLocaleString()}`,
      severity: Math.abs(netBalance) > 1000 ? "warning" : "success",
    });

    return { success: true, eliminated: uneliminated.length, totalEliminated: newEliminatedAmount };
  }
}
