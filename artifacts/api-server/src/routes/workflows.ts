import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { workflowsTable, companiesTable, financialsTable, issuesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  const workflows = await db.select().from(workflowsTable);
  res.json(workflows.map(w => ({
    id: String(w.id),
    companyId: w.companyId,
    companyName: w.companyName,
    period: w.period,
    status: w.status,
    progress: parseFloat(String(w.progress)),
    currentStep: w.currentStep,
    completedSteps: w.completedSteps as string[],
    blockedReason: w.blockedReason || undefined,
    updatedAt: w.updatedAt.toISOString(),
  })));
});

router.get("/overview", async (_req, res) => {
  const period = "2026-01";
  const workflows = await db.select().from(workflowsTable).where(eq(workflowsTable.period, period));
  const financials = await db.select().from(financialsTable).where(eq(financialsTable.period, period));
  const issues = await db.select().from(issuesTable);

  const totalCompanies = workflows.length;
  const completedCompanies = workflows.filter(w => w.status === "completed").length;
  const inProgressCompanies = workflows.filter(w => w.status === "running").length;
  const blockedCompanies = workflows.filter(w => w.status === "blocked").length;
  const overallProgress = totalCompanies > 0
    ? workflows.reduce((sum, w) => sum + parseFloat(String(w.progress)), 0) / totalCompanies
    : 0;

  const totalRevenue = financials.reduce((sum, f) => sum + parseFloat(f.revenue), 0);
  const totalEbitda = financials.reduce((sum, f) => sum + parseFloat(f.ebitda), 0);
  const totalCash = financials.reduce((sum, f) => sum + parseFloat(f.cash), 0);
  const totalIssues = issues.filter(i => i.status === "open").length;
  const criticalIssues = issues.filter(i => i.status === "open" && i.severity === "critical").length;

  const remainingProgress = 100 - overallProgress;
  const estimatedCompletionHours = remainingProgress * 0.24;

  res.json({
    period,
    totalCompanies,
    completedCompanies,
    inProgressCompanies,
    blockedCompanies,
    overallProgress,
    totalRevenue,
    totalEbitda,
    totalCash,
    totalIssues,
    criticalIssues,
    estimatedCompletionHours,
  });
});

router.post("/trigger", async (req, res) => {
  const { period = "2026-01", companyIds } = req.body;
  const companies = await db.select().from(companiesTable);
  const targetCompanies = companyIds ? companies.filter(c => companyIds.includes(c.id)) : companies;

  const workflowIds: string[] = [];
  for (const company of targetCompanies) {
    const existing = await db.select().from(workflowsTable)
      .where(eq(workflowsTable.companyId, company.id))
      .limit(1);
    if (existing.length) {
      workflowIds.push(String(existing[0].id));
    }
  }

  // Import and trigger the orchestrator
  const { AgentOrchestrator } = await import("../agents/orchestrator.js");
  const orchestrator = AgentOrchestrator.getInstance();
  orchestrator.triggerClose(period, targetCompanies.map(c => c.id));

  res.json({
    success: true,
    message: `Month-end close triggered for ${targetCompanies.length} companies in period ${period}`,
    workflowIds,
  });
});

export default router;
