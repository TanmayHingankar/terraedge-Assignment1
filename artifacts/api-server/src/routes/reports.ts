import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { financialsTable, companiesTable, intercompanyTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/consolidated", async (req, res) => {
  const period = (req.query.period as string) || "2026-01";
  const financials = await db.select().from(financialsTable).where(eq(financialsTable.period, period));
  const companies = await db.select().from(companiesTable);
  const companyMap = new Map(companies.map(c => [c.id, c]));

  const totalRevenue = financials.reduce((sum, f) => sum + parseFloat(f.revenue), 0);
  const totalEbitda = financials.reduce((sum, f) => sum + parseFloat(f.ebitda), 0);
  const totalCash = financials.reduce((sum, f) => sum + parseFloat(f.cash), 0);
  const totalDebt = financials.reduce((sum, f) => sum + parseFloat(f.totalLiabilities), 0);

  const revenueByCompany = financials.map(f => ({
    company: companyMap.get(f.companyId)?.name || f.companyId,
    companyId: f.companyId,
    revenue: parseFloat(f.revenue),
    budget: parseFloat(f.budgetRevenue),
  })).sort((a, b) => b.revenue - a.revenue);

  const ebitdaByCompany = financials.map(f => {
    const revenue = parseFloat(f.revenue);
    const ebitda = parseFloat(f.ebitda);
    return {
      company: companyMap.get(f.companyId)?.name || f.companyId,
      companyId: f.companyId,
      ebitda,
      margin: revenue > 0 ? (ebitda / revenue) * 100 : 0,
    };
  }).sort((a, b) => b.ebitda - a.ebitda);

  // Monthly trend (3 months)
  const periods = ["2025-11", "2025-12", "2026-01"];
  const allFinancials = await db.select().from(financialsTable);
  const monthlyTrend = periods.map(p => {
    const monthFins = allFinancials.filter(f => f.period === p);
    return {
      month: p,
      revenue: monthFins.reduce((sum, f) => sum + parseFloat(f.revenue), 0),
      ebitda: monthFins.reduce((sum, f) => sum + parseFloat(f.ebitda), 0),
      cash: monthFins.reduce((sum, f) => sum + parseFloat(f.cash), 0),
    };
  });

  res.json({
    period,
    generatedAt: new Date().toISOString(),
    totalRevenue,
    totalEbitda,
    totalCash,
    totalDebt,
    revenueByCompany,
    ebitdaByCompany,
    monthlyTrend,
  });
});

router.get("/intercompany", async (req, res) => {
  const period = (req.query.period as string) || "2026-01";
  const transactions = await db.select().from(intercompanyTable).where(eq(intercompanyTable.period, period));

  const totalEliminated = transactions.filter(t => t.eliminated).reduce((sum, t) => sum + parseFloat(t.amount), 0);
  const uneliminated = transactions.filter(t => !t.eliminated);

  res.json({
    period,
    transactions: transactions.map(t => ({
      id: String(t.id),
      sellingEntity: t.sellingEntity,
      buyingEntity: t.buyingEntity,
      description: t.description,
      amount: parseFloat(t.amount),
      eliminated: t.eliminated,
      date: t.date.toISOString(),
    })),
    totalEliminated,
    uneliminated: uneliminated.map(t => ({
      id: String(t.id),
      sellingEntity: t.sellingEntity,
      buyingEntity: t.buyingEntity,
      description: t.description,
      amount: parseFloat(t.amount),
      eliminated: t.eliminated,
      date: t.date.toISOString(),
    })),
  });
});

export default router;
