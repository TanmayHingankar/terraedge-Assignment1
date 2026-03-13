import { BaseAgent } from "./base.js";
import { db } from "@workspace/db";
import { variancesTable, financialsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const VARIANCE_COMMENTARIES: Record<string, { commentary: string; action: string }> = {
  revenue_up: {
    commentary: "Revenue exceeded budget driven by strong new customer acquisition and upsell activity. Pipeline conversion improved significantly vs prior quarter.",
    action: "Document revenue drivers; validate all contracts are properly recognized per ASC 606."
  },
  revenue_down: {
    commentary: "Revenue missed budget due to delayed deal closings pushed to next month and higher-than-expected churn in SMB segment.",
    action: "Review pipeline and churn analysis with sales team. Assess Q2 guidance."
  },
  cogs_up: {
    commentary: "COGS increase driven by higher raw material costs (+8% QoQ) and overtime labor for production ramp-up to meet demand.",
    action: "Review supplier contracts for price renegotiation opportunities. Analyze overtime drivers."
  },
  opex_up: {
    commentary: "Operating expense overage primarily from accelerated marketing spend for Q1 product launch and above-plan T&E as sales team expanded territories.",
    action: "Obtain vendor invoices for marketing spend. Confirm marketing vs COGS classification."
  },
  sg_a_up: {
    commentary: "SG&A increase reflects new headcount onboarded ahead of plan and severance for restructuring. One-time items represent ~60% of variance.",
    action: "Break out one-time vs recurring SG&A. Update forecast for ongoing run-rate."
  },
  default: {
    commentary: "Variance identified requiring management explanation and supporting documentation.",
    action: "Gather supporting documentation and prepare variance explanation for management review."
  }
};

function getCommentary(accountName: string, variancePct: number): { commentary: string; action: string } {
  const name = accountName.toLowerCase();
  if (name.includes("revenue") || name.includes("subscription") || name.includes("sales")) {
    return variancePct > 0 ? VARIANCE_COMMENTARIES.revenue_up : VARIANCE_COMMENTARIES.revenue_down;
  }
  if (name.includes("cogs") || name.includes("cost of")) return VARIANCE_COMMENTARIES.cogs_up;
  if (name.includes("marketing") || name.includes("advertising")) return VARIANCE_COMMENTARIES.opex_up;
  if (name.includes("sg&a") || name.includes("salaries") || name.includes("wages")) return VARIANCE_COMMENTARIES.sg_a_up;
  return VARIANCE_COMMENTARIES.default;
}

export class VarianceAgent extends BaseAgent {
  constructor() {
    super("variance_agent", "Variance Analysis Agent");
  }

  async run(companyId: string, companyName: string, period: string) {
    await this.log({
      companyId, companyName, period,
      action: "started",
      message: `Starting variance analysis for ${companyName}`,
      severity: "info",
    });

    await this.sleep(1000);

    const financials = await db.select().from(financialsTable)
      .where(and(eq(financialsTable.companyId, companyId), eq(financialsTable.period, period)));

    if (!financials.length) {
      await this.log({ companyId, companyName, period, action: "error", message: "No financial data found", severity: "error" });
      return { success: false };
    }

    const f = financials[0];
    const analyses = [
      { code: "4000", name: "Revenue", actual: parseFloat(f.revenue), budget: parseFloat(f.budgetRevenue), prior: parseFloat(f.priorRevenue) },
      { code: "5000", name: "Cost of Goods Sold", actual: parseFloat(f.cogs), budget: parseFloat(f.budgetCogs), prior: 0 },
      { code: "4100", name: "Gross Profit", actual: parseFloat(f.grossProfit), budget: parseFloat(f.budgetGrossProfit), prior: 0 },
      { code: "6000", name: "Operating Expenses", actual: parseFloat(f.operatingExpenses), budget: parseFloat(f.budgetOpex), prior: 0 },
      { code: "9000", name: "EBITDA", actual: parseFloat(f.ebitda), budget: parseFloat(f.budgetEbitda), prior: 0 },
    ];

    let materialVarCount = 0;

    for (const item of analyses) {
      if (item.budget === 0) continue;
      const varianceAmount = item.actual - item.budget;
      const variancePct = (varianceAmount / Math.abs(item.budget)) * 100;
      const isMaterial = Math.abs(varianceAmount) > 50000 || Math.abs(variancePct) > 10;

      if (!isMaterial) continue;
      materialVarCount++;

      const materiality = Math.abs(variancePct) > 25 || Math.abs(varianceAmount) > 500000 ? "critical" :
        Math.abs(variancePct) > 15 || Math.abs(varianceAmount) > 200000 ? "high" :
        Math.abs(variancePct) > 10 || Math.abs(varianceAmount) > 50000 ? "medium" : "low";

      const { commentary, action } = getCommentary(item.name, variancePct);

      // Delete existing variance first, then insert fresh
      await db.delete(variancesTable).where(
        and(eq(variancesTable.companyId, companyId), eq(variancesTable.period, period), eq(variancesTable.accountCode, item.code))
      );

      await db.insert(variancesTable).values({
        companyId, period,
        accountCode: item.code,
        accountName: item.name,
        actual: String(item.actual),
        budget: String(item.budget),
        priorPeriod: String(item.prior),
        varianceAmount: String(varianceAmount),
        variancePct: String(variancePct),
        materiality,
        commentary,
        recommendedAction: action,
      });

      await this.log({
        companyId, companyName, period,
        action: "variance_found",
        message: `${item.name}: Actual $${item.actual.toLocaleString()} vs Budget $${item.budget.toLocaleString()} | Variance: ${variancePct.toFixed(1)}% [${materiality.toUpperCase()}]`,
        severity: materiality === "critical" || materiality === "high" ? "warning" : "info",
      });
    }

    await this.sleep(500);
    await this.log({
      companyId, companyName, period,
      action: "completed",
      message: `Variance analysis complete. ${materialVarCount} material variances identified for ${companyName}.`,
      severity: materialVarCount > 2 ? "warning" : "success",
    });

    return { success: true, materialVariances: materialVarCount };
  }
}
