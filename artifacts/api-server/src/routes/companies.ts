import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  companiesTable, workflowsTable, financialsTable,
  issuesTable, variancesTable, trialBalancesTable, agentLogsTable
} from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  const companies = await db.select().from(companiesTable);
  const workflows = await db.select().from(workflowsTable);
  const issues = await db.select().from(issuesTable);
  const financials = await db.select().from(financialsTable).where(eq(financialsTable.period, "2026-01"));

  const result = companies.map(c => {
    const wf = workflows.find(w => w.companyId === c.id && w.period === "2026-01");
    const companyIssues = issues.filter(i => i.companyId === c.id && i.status === "open");
    const fin = financials.find(f => f.companyId === c.id);
    const progress = wf ? parseFloat(String(wf.progress)) : 0;

    let status: "green" | "yellow" | "red" = "green";
    const criticalIssues = companyIssues.filter(i => i.severity === "critical").length;
    const highIssues = companyIssues.filter(i => i.severity === "high").length;
    if (criticalIssues > 0 || wf?.status === "blocked") status = "red";
    else if (highIssues > 1 || progress < 50) status = "yellow";

    return {
      id: c.id,
      name: c.name,
      industry: c.industry,
      revenue: fin ? parseFloat(fin.revenue) : parseFloat(c.revenueAnnual) / 12,
      employees: c.employees,
      status,
      closeProgress: progress,
      currentPeriod: c.currentPeriod,
      issueCount: companyIssues.length,
      ebitda: fin ? parseFloat(fin.ebitda) : 0,
      cashPosition: fin ? parseFloat(fin.cash) : 0,
      growthRate: parseFloat(c.growthRate),
    };
  });

  res.json(result);
});

router.get("/:companyId", async (req, res) => {
  const { companyId } = req.params;
  const company = await db.select().from(companiesTable).where(eq(companiesTable.id, companyId)).limit(1);
  if (!company.length) return res.status(404).json({ error: "Company not found" });

  const c = company[0];
  const wf = await db.select().from(workflowsTable).where(and(eq(workflowsTable.companyId, companyId), eq(workflowsTable.period, "2026-01"))).limit(1);
  const issues = await db.select().from(issuesTable).where(and(eq(issuesTable.companyId, companyId), eq(issuesTable.status, "open")));
  const fin = await db.select().from(financialsTable).where(and(eq(financialsTable.companyId, companyId), eq(financialsTable.period, "2026-01"))).limit(1);
  const auditLogs = await db.select().from(agentLogsTable).where(eq(agentLogsTable.companyId, companyId)).limit(20);

  const progress = wf.length ? parseFloat(String(wf[0].progress)) : 0;
  const criticalIssues = issues.filter(i => i.severity === "critical").length;
  const highIssues = issues.filter(i => i.severity === "high").length;

  let status: "green" | "yellow" | "red" = "green";
  if (criticalIssues > 0 || wf[0]?.status === "blocked") status = "red";
  else if (highIssues > 1 || progress < 50) status = "yellow";

  res.json({
    id: c.id,
    name: c.name,
    industry: c.industry,
    revenue: fin.length ? parseFloat(fin[0].revenue) : parseFloat(c.revenueAnnual) / 12,
    employees: c.employees,
    status,
    closeProgress: progress,
    currentPeriod: c.currentPeriod,
    issueCount: issues.length,
    ebitda: fin.length ? parseFloat(fin[0].ebitda) : 0,
    cashPosition: fin.length ? parseFloat(fin[0].cash) : 0,
    growthRate: parseFloat(c.growthRate),
    auditTrail: auditLogs.map(l => ({
      id: String(l.id),
      agentName: l.agentName,
      agentDisplayName: l.agentDisplayName,
      companyId: l.companyId,
      companyName: l.companyName,
      period: l.period,
      action: l.action,
      message: l.message,
      severity: l.severity,
      payload: l.payload,
      timestamp: l.timestamp.toISOString(),
    })),
    recentIssues: issues.slice(0, 5).map(i => ({
      id: String(i.id),
      companyId: i.companyId,
      type: i.type,
      description: i.description,
      severity: i.severity,
      agentName: i.agentName,
      status: i.status,
      createdAt: i.createdAt.toISOString(),
      estimatedAmount: parseFloat(i.estimatedAmount),
    })),
  });
});

router.get("/:companyId/financials", async (req, res) => {
  const { companyId } = req.params;
  const period = (req.query.period as string) || "2026-01";
  const fin = await db.select().from(financialsTable).where(and(eq(financialsTable.companyId, companyId), eq(financialsTable.period, period))).limit(1);

  if (!fin.length) return res.status(404).json({ error: "Financials not found" });
  const f = fin[0];

  res.json({
    companyId,
    period,
    incomeStatement: {
      revenue: parseFloat(f.revenue),
      budgetRevenue: parseFloat(f.budgetRevenue),
      priorRevenue: parseFloat(f.priorRevenue),
      cogs: parseFloat(f.cogs),
      budgetCogs: parseFloat(f.budgetCogs),
      grossProfit: parseFloat(f.grossProfit),
      budgetGrossProfit: parseFloat(f.budgetGrossProfit),
      operatingExpenses: parseFloat(f.operatingExpenses),
      budgetOpex: parseFloat(f.budgetOpex),
      ebitda: parseFloat(f.ebitda),
      budgetEbitda: parseFloat(f.budgetEbitda),
      netIncome: parseFloat(f.netIncome),
    },
    balanceSheet: {
      cash: parseFloat(f.cash),
      accountsReceivable: parseFloat(f.accountsReceivable),
      inventory: parseFloat(f.inventory),
      totalAssets: parseFloat(f.totalAssets),
      accountsPayable: parseFloat(f.accountsPayable),
      accruedExpenses: parseFloat(f.accruedExpenses),
      deferredRevenue: parseFloat(f.deferredRevenue),
      totalLiabilities: parseFloat(f.totalLiabilities),
      equity: parseFloat(f.equity),
    },
    cashFlow: {
      operatingCashFlow: parseFloat(f.operatingCashFlow),
      investingCashFlow: parseFloat(f.investingCashFlow),
      financingCashFlow: parseFloat(f.financingCashFlow),
      netCashFlow: parseFloat(f.netCashFlow),
      beginningCash: parseFloat(f.beginningCash),
      endingCash: parseFloat(f.endingCash),
    },
  });
});

router.get("/:companyId/variances", async (req, res) => {
  const { companyId } = req.params;
  const period = (req.query.period as string) || "2026-01";
  const variances = await db.select().from(variancesTable).where(and(eq(variancesTable.companyId, companyId), eq(variancesTable.period, period)));

  res.json(variances.map(v => ({
    id: String(v.id),
    accountCode: v.accountCode,
    accountName: v.accountName,
    actual: parseFloat(v.actual),
    budget: parseFloat(v.budget),
    priorPeriod: parseFloat(v.priorPeriod),
    varianceAmount: parseFloat(v.varianceAmount),
    variancePct: parseFloat(v.variancePct),
    materiality: v.materiality,
    commentary: v.commentary || "",
    recommendedAction: v.recommendedAction || "",
    period: v.period,
  })));
});

router.get("/:companyId/issues", async (req, res) => {
  const { companyId } = req.params;
  const issues = await db.select().from(issuesTable).where(eq(issuesTable.companyId, companyId));

  res.json(issues.map(i => ({
    id: String(i.id),
    companyId: i.companyId,
    type: i.type,
    description: i.description,
    severity: i.severity,
    agentName: i.agentName,
    status: i.status,
    createdAt: i.createdAt.toISOString(),
    estimatedAmount: parseFloat(i.estimatedAmount),
  })));
});

router.get("/:companyId/trial-balance", async (req, res) => {
  const { companyId } = req.params;
  const period = (req.query.period as string) || "2026-01";
  const entries = await db.select().from(trialBalancesTable).where(and(eq(trialBalancesTable.companyId, companyId), eq(trialBalancesTable.period, period)));

  res.json(entries.map(e => ({
    accountCode: e.accountCode,
    accountName: e.accountName,
    debit: parseFloat(e.debit),
    credit: parseFloat(e.credit),
    balance: parseFloat(e.balance),
    accountType: e.accountType,
  })));
});

export default router;
