import { db } from "@workspace/db";
import {
  companiesTable, trialBalancesTable, financialsTable,
  workflowsTable, issuesTable, variancesTable, intercompanyTable, agentLogsTable
} from "@workspace/db";

const COMPANIES = [
  { id: "techforge_saas", name: "TechForge SaaS", industry: "SaaS", revenueAnnual: 45_000_000, employees: 180, grossMargin: 0.72, growthRate: 0.35, hasInventory: false },
  { id: "precisionmfg_inc", name: "PrecisionMfg Inc", industry: "Manufacturing", revenueAnnual: 120_000_000, employees: 450, grossMargin: 0.32, growthRate: 0.08, hasInventory: true },
  { id: "retailco", name: "RetailCo", industry: "Retail", revenueAnnual: 200_000_000, employees: 1200, grossMargin: 0.38, growthRate: 0.12, hasInventory: true },
  { id: "healthservices_plus", name: "HealthServices Plus", industry: "Healthcare Services", revenueAnnual: 35_000_000, employees: 220, grossMargin: 0.55, growthRate: 0.18, hasInventory: false },
  { id: "logisticspro", name: "LogisticsPro", industry: "Transportation", revenueAnnual: 80_000_000, employees: 350, grossMargin: 0.22, growthRate: 0.15, hasInventory: false },
  { id: "industrialsupply_co", name: "IndustrialSupply Co", industry: "Distribution", revenueAnnual: 150_000_000, employees: 280, grossMargin: 0.18, growthRate: 0.06, hasInventory: true },
  { id: "dataanalytics_corp", name: "DataAnalytics Corp", industry: "Professional Services", revenueAnnual: 25_000_000, employees: 95, grossMargin: 0.65, growthRate: 0.22, hasInventory: false },
  { id: "ecopackaging_ltd", name: "EcoPackaging Ltd", industry: "Manufacturing", revenueAnnual: 60_000_000, employees: 310, grossMargin: 0.28, growthRate: 0.25, hasInventory: true },
];

const PERIODS = ["2025-11", "2025-12", "2026-01"];

function rnd(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function genFinancials(company: typeof COMPANIES[0], period: string) {
  const baseMonthlyRevenue = company.revenueAnnual / 12;
  const periodIndex = PERIODS.indexOf(period);
  const growthFactor = 1 + (company.growthRate / 12) * periodIndex;
  const seasonality = company.industry === "Retail" && period === "2025-12" ? 1.35 : 1.0;
  const revenue = round2(baseMonthlyRevenue * growthFactor * seasonality * rnd(0.95, 1.05));
  const budgetRevenue = round2(baseMonthlyRevenue * growthFactor);

  // Intentionally plant some variances
  const revenueVarianceMultiplier = company.id === "techforge_saas" ? 1.18 : company.id === "logisticspro" ? 0.87 : 1.0;
  const actualRevenue = round2(revenue * revenueVarianceMultiplier);

  const cogs = round2(actualRevenue * (1 - company.grossMargin));
  const budgetCogs = round2(budgetRevenue * (1 - company.grossMargin));
  const grossProfit = round2(actualRevenue - cogs);
  const budgetGrossProfit = round2(budgetRevenue - budgetCogs);

  const opexRatio = company.industry === "SaaS" ? 0.55 : company.industry === "Manufacturing" ? 0.20 : 0.30;
  const opexMultiplier = company.id === "precisionmfg_inc" ? 1.22 : 1.0; // Intentional overage
  const operatingExpenses = round2(grossProfit * opexRatio * opexMultiplier);
  const budgetOpex = round2(budgetGrossProfit * opexRatio);
  const ebitda = round2(grossProfit - operatingExpenses);
  const budgetEbitda = round2(budgetGrossProfit - budgetOpex);
  const netIncome = round2(ebitda * 0.72);

  const priorRevenue = round2(baseMonthlyRevenue * (periodIndex > 0 ? 1 + (company.growthRate / 12) * (periodIndex - 1) : 0.95));

  // Balance sheet
  const dso = company.industry === "SaaS" ? 35 : 45;
  const cash = round2(actualRevenue * rnd(1.5, 3.0));
  const accountsReceivable = round2((actualRevenue / 30) * dso);
  const inventory = company.hasInventory ? round2(cogs * rnd(0.5, 1.5)) : 0;
  const totalAssets = round2(cash + accountsReceivable + inventory + company.revenueAnnual * 0.5);
  const accountsPayable = round2((cogs / 30) * 30);
  const accruedExpenses = round2(operatingExpenses * rnd(0.08, 0.15));
  const deferredRevenue = company.industry === "SaaS" ? round2(actualRevenue * rnd(1.0, 2.5)) : 0;
  const totalLiabilities = round2(accountsPayable + accruedExpenses + deferredRevenue + company.revenueAnnual * rnd(0.5, 1.5));
  const equity = round2(totalAssets - totalLiabilities);

  // Cash flow
  const operatingCashFlow = round2(ebitda * rnd(0.85, 1.05));
  const investingCashFlow = round2(-company.revenueAnnual * 0.02);
  const financingCashFlow = round2(-company.revenueAnnual * 0.01);
  const netCashFlow = round2(operatingCashFlow + investingCashFlow + financingCashFlow);
  const endingCash = round2(cash);
  const beginningCash = round2(endingCash - netCashFlow);

  return {
    companyId: company.id, period,
    revenue: String(actualRevenue), budgetRevenue: String(budgetRevenue), priorRevenue: String(priorRevenue),
    cogs: String(cogs), budgetCogs: String(budgetCogs),
    grossProfit: String(grossProfit), budgetGrossProfit: String(budgetGrossProfit),
    operatingExpenses: String(operatingExpenses), budgetOpex: String(budgetOpex),
    ebitda: String(ebitda), budgetEbitda: String(budgetEbitda),
    netIncome: String(netIncome),
    cash: String(cash), accountsReceivable: String(accountsReceivable), inventory: String(inventory),
    totalAssets: String(totalAssets), accountsPayable: String(accountsPayable),
    accruedExpenses: String(accruedExpenses), deferredRevenue: String(deferredRevenue),
    totalLiabilities: String(totalLiabilities), equity: String(equity),
    operatingCashFlow: String(operatingCashFlow), investingCashFlow: String(investingCashFlow),
    financingCashFlow: String(financingCashFlow), netCashFlow: String(netCashFlow),
    beginningCash: String(beginningCash), endingCash: String(endingCash),
  };
}

function genTrialBalance(company: typeof COMPANIES[0], period: string) {
  const fin = genFinancials(company, period);
  const revenue = parseFloat(fin.revenue);
  const cogs = parseFloat(fin.cogs);
  const opex = parseFloat(fin.operatingExpenses);

  const entries = [
    // Assets
    { accountCode: "1000", accountName: "Cash and Cash Equivalents", debit: String(round2(revenue * rnd(1.5, 2.5))), credit: "0", accountType: "Asset" },
    { accountCode: "1100", accountName: "Accounts Receivable", debit: String(round2(revenue * rnd(1.2, 2.0))), credit: "0", accountType: "Asset" },
    { accountCode: "1150", accountName: "Allowance for Doubtful Accounts", debit: "0", credit: String(round2(revenue * 0.02)), accountType: "Asset" },
    ...(company.hasInventory ? [
      { accountCode: "1200", accountName: "Inventory - Raw Materials", debit: String(round2(cogs * 0.3)), credit: "0", accountType: "Asset" },
      { accountCode: "1210", accountName: "Inventory - Work in Process", debit: String(round2(cogs * 0.1)), credit: "0", accountType: "Asset" },
      { accountCode: "1220", accountName: "Inventory - Finished Goods", debit: String(round2(cogs * 0.4)), credit: "0", accountType: "Asset" },
    ] : []),
    { accountCode: "1300", accountName: "Prepaid Expenses", debit: String(round2(opex * 0.05)), credit: "0", accountType: "Asset" },
    { accountCode: "1400", accountName: "Property, Plant & Equipment", debit: String(round2(company.revenueAnnual * 0.4)), credit: "0", accountType: "Asset" },
    { accountCode: "1450", accountName: "Accumulated Depreciation", debit: "0", credit: String(round2(company.revenueAnnual * 0.15)), accountType: "Asset" },
    // Liabilities
    { accountCode: "2000", accountName: "Accounts Payable", debit: "0", credit: String(round2(cogs * 0.3)), accountType: "Liability" },
    { accountCode: "2100", accountName: "Accrued Expenses", debit: "0", credit: String(round2(opex * 0.10)), accountType: "Liability" },
    { accountCode: "2150", accountName: "Accrued Payroll", debit: "0", credit: String(round2(opex * 0.08)), accountType: "Liability" },
    ...(company.industry === "SaaS" ? [
      { accountCode: "2200", accountName: "Deferred Revenue", debit: "0", credit: String(round2(revenue * 1.5)), accountType: "Liability" }
    ] : []),
    { accountCode: "2400", accountName: "Long-term Debt", debit: "0", credit: String(round2(company.revenueAnnual * 0.8)), accountType: "Liability" },
    // Equity
    { accountCode: "3000", accountName: "Common Stock", debit: "0", credit: String(round2(company.revenueAnnual * 0.5)), accountType: "Equity" },
    { accountCode: "3100", accountName: "Retained Earnings", debit: "0", credit: String(round2(company.revenueAnnual * 0.2)), accountType: "Equity" },
    // Revenue
    ...(company.industry === "SaaS" ? [
      { accountCode: "4200", accountName: "Subscription Revenue", debit: "0", credit: String(round2(revenue * 0.85)), accountType: "Revenue" },
      { accountCode: "4100", accountName: "Professional Services Revenue", debit: "0", credit: String(round2(revenue * 0.15)), accountType: "Revenue" },
    ] : company.industry === "Manufacturing" || company.industry === "Distribution" ? [
      { accountCode: "4000", accountName: "Product Sales", debit: "0", credit: String(revenue), accountType: "Revenue" },
    ] : [
      { accountCode: "4100", accountName: "Service Revenue", debit: "0", credit: String(revenue), accountType: "Revenue" },
    ]),
    // COGS
    ...(company.hasInventory ? [
      { accountCode: "5000", accountName: "Cost of Goods Sold - Materials", debit: String(round2(cogs * 0.5)), credit: "0", accountType: "COGS" },
      { accountCode: "5100", accountName: "Cost of Goods Sold - Labor", debit: String(round2(cogs * 0.3)), credit: "0", accountType: "COGS" },
      { accountCode: "5200", accountName: "Cost of Goods Sold - Overhead", debit: String(round2(cogs * 0.2)), credit: "0", accountType: "COGS" },
    ] : [
      { accountCode: "5300", accountName: "Cost of Services", debit: String(cogs), credit: "0", accountType: "COGS" },
    ]),
    // Operating Expenses
    { accountCode: "6000", accountName: "Salaries and Wages", debit: String(round2(opex * 0.45)), credit: "0", accountType: "Operating Expense" },
    { accountCode: "6100", accountName: "Employee Benefits", debit: String(round2(opex * 0.09)), credit: "0", accountType: "Operating Expense" },
    { accountCode: "6200", accountName: "Rent", debit: String(round2(opex * 0.06)), credit: "0", accountType: "Operating Expense" },
    { accountCode: "6300", accountName: "Utilities", debit: String(round2(opex * 0.02)), credit: "0", accountType: "Operating Expense" },
    { accountCode: "6400", accountName: "Insurance", debit: String(round2(opex * 0.02)), credit: "0", accountType: "Operating Expense" },
    { accountCode: "6500", accountName: "Professional Fees", debit: String(round2(opex * 0.04)), credit: "0", accountType: "Operating Expense" },
    // Intentional issue: Marketing in COGS for some companies
    ...(company.id === "precisionmfg_inc" ? [
      { accountCode: "5000", accountName: "Marketing Expense (MISCLASSIFIED)", debit: String(round2(opex * 0.05)), credit: "0", accountType: "COGS" },
    ] : []),
    { accountCode: "7000", accountName: "Sales and Marketing", debit: String(round2(opex * (company.industry === "SaaS" ? 0.22 : 0.10))), credit: "0", accountType: "Operating Expense" },
    { accountCode: "7100", accountName: "Advertising", debit: String(round2(opex * 0.05)), credit: "0", accountType: "Operating Expense" },
    { accountCode: "7200", accountName: "Travel and Entertainment", debit: String(round2(opex * 0.03)), credit: "0", accountType: "Operating Expense" },
    ...(company.industry === "SaaS" || company.industry === "Professional Services" ? [
      { accountCode: "8000", accountName: "Research and Development", debit: String(round2(opex * 0.18)), credit: "0", accountType: "Operating Expense" },
    ] : []),
    { accountCode: "9000", accountName: "Depreciation Expense", debit: String(round2(opex * 0.04)), credit: "0", accountType: "Operating Expense" },
    { accountCode: "9100", accountName: "Amortization Expense", debit: String(round2(opex * 0.02)), credit: "0", accountType: "Operating Expense" },
    { accountCode: "9500", accountName: "Interest Expense", debit: String(round2(opex * 0.03)), credit: "0", accountType: "Operating Expense" },
  ];

  return entries.map(e => ({
    ...e,
    companyId: company.id,
    period,
    balance: String(round2(parseFloat(e.debit) - parseFloat(e.credit))),
  }));
}

function genIntercompanyTransactions() {
  const pairs = [
    { selling: "industrialsupply_co", buying: "precisionmfg_inc", desc: "Raw materials supply", base: 125_000 },
    { selling: "techforge_saas", buying: "dataanalytics_corp", desc: "Software licenses", base: 45_000 },
    { selling: "ecopackaging_ltd", buying: "retailco", desc: "Packaging materials", base: 85_000 },
    { selling: "logisticspro", buying: "retailco", desc: "Logistics services", base: 220_000 },
    { selling: "industrialsupply_co", buying: "ecopackaging_ltd", desc: "Industrial components", base: 60_000 },
    { selling: "techforge_saas", buying: "healthservices_plus", desc: "Healthcare IT platform", base: 35_000 },
    { selling: "dataanalytics_corp", buying: "precisionmfg_inc", desc: "Analytics consulting", base: 55_000 },
    { selling: "logisticspro", buying: "industrialsupply_co", desc: "Warehouse logistics", base: 95_000 },
    { selling: "ecopackaging_ltd", buying: "healthservices_plus", desc: "Medical packaging", base: 28_000 },
    { selling: "techforge_saas", buying: "logisticspro", desc: "Fleet management software", base: 42_000 },
  ];

  const results = [];
  let counter = 1;

  for (const period of PERIODS) {
    for (const pair of pairs) {
      const amount = round2(pair.base * rnd(0.85, 1.15));
      const isEliminated = period !== "2026-01" || counter % 8 !== 0; // Some uneliminated in current period
      results.push({
        transactionId: `IC-${period}-${String(counter).padStart(3, "0")}`,
        period,
        sellingEntity: pair.selling,
        buyingEntity: pair.buying,
        description: pair.desc,
        amount: String(amount),
        eliminated: isEliminated,
        date: new Date(`${period}-15`),
      });
      counter++;
    }
  }

  return results;
}

function genWorkflowStates() {
  const WORKFLOW_STEPS = [
    "trial_balance_validation", "variance_analysis", "cash_reconciliation",
    "accrual_verification", "revenue_recognition", "expense_categorization",
    "intercompany_elimination", "consolidation", "reporting"
  ];

  const progressMap: Record<string, { progress: number; status: string; completedSteps: string[] }> = {
    "techforge_saas": { progress: 88, status: "running", completedSteps: WORKFLOW_STEPS.slice(0, 7) },
    "precisionmfg_inc": { progress: 100, status: "completed", completedSteps: WORKFLOW_STEPS },
    "retailco": { progress: 55, status: "running", completedSteps: WORKFLOW_STEPS.slice(0, 5) },
    "healthservices_plus": { progress: 100, status: "completed", completedSteps: WORKFLOW_STEPS },
    "logisticspro": { progress: 35, status: "blocked", completedSteps: WORKFLOW_STEPS.slice(0, 3) },
    "industrialsupply_co": { progress: 70, status: "running", completedSteps: WORKFLOW_STEPS.slice(0, 6) },
    "dataanalytics_corp": { progress: 100, status: "completed", completedSteps: WORKFLOW_STEPS },
    "ecopackaging_ltd": { progress: 45, status: "running", completedSteps: WORKFLOW_STEPS.slice(0, 4) },
  };

  return COMPANIES.map(c => ({
    companyId: c.id,
    companyName: c.name,
    period: "2026-01",
    ...progressMap[c.id],
    currentStep: progressMap[c.id].status === "completed" ? "reporting" : WORKFLOW_STEPS[progressMap[c.id].completedSteps.length] || "reporting",
    blockedReason: c.id === "logisticspro" ? "Missing bank statement data for December reconciliation" : undefined,
  }));
}

function genIssues() {
  return [
    { companyId: "precisionmfg_inc", type: "miscategorized", description: "Marketing expense ($45,000) classified in COGS account 5000 - should be Sales & Marketing", severity: "medium", agentName: "trial_balance_agent", status: "open", estimatedAmount: "45000" },
    { companyId: "techforge_saas", type: "missing_accrual", description: "Year-end bonus accrual not booked. Expected ~$280,000 based on headcount and bonus plan", severity: "high", agentName: "accrual_agent", status: "open", estimatedAmount: "280000" },
    { companyId: "techforge_saas", type: "revenue_timing", description: "Revenue 18% above budget - verify no Q2 pull-forward in annual license renewals", severity: "high", agentName: "revenue_agent", status: "open", estimatedAmount: "125000" },
    { companyId: "logisticspro", type: "unreconciled", description: "Cash reconciliation difference of $52,400 - missing bank statement for Dec 31 cutoff", severity: "critical", agentName: "cash_recon_agent", status: "open", estimatedAmount: "52400" },
    { companyId: "retailco", type: "missing_accrual", description: "Holiday season returns reserve not accrued. Estimated returns based on prior year: ~$340,000", severity: "high", agentName: "accrual_agent", status: "open", estimatedAmount: "340000" },
    { companyId: "industrialsupply_co", type: "variance", description: "SG&A variance 22% over budget driven by unplanned consulting fees and headcount", severity: "medium", agentName: "variance_agent", status: "open", estimatedAmount: "185000" },
    { companyId: "ecopackaging_ltd", type: "missing_accrual", description: "Utilities accrual missing for January - expected based on December average: $22,000", severity: "medium", agentName: "accrual_agent", status: "open", estimatedAmount: "22000" },
    { companyId: "precisionmfg_inc", type: "variance", description: "COGS 22% over budget - investigate raw material price increases and labor overtime", severity: "high", agentName: "variance_agent", status: "open", estimatedAmount: "680000" },
    { companyId: "healthservices_plus", type: "revenue_timing", description: "Deferred revenue amortization schedule not updated - potential under-recognition", severity: "medium", agentName: "revenue_agent", status: "resolved", estimatedAmount: "45000" },
    { companyId: "dataanalytics_corp", type: "intercompany", description: "Intercompany service fee from TechForge SaaS ($42,000) recorded but not eliminated", severity: "medium", agentName: "intercompany_agent", status: "open", estimatedAmount: "42000" },
  ];
}

function genAgentLogs() {
  const agents = [
    { name: "orchestrator_agent", display: "Orchestrator Agent" },
    { name: "trial_balance_agent", display: "Trial Balance Validator" },
    { name: "variance_agent", display: "Variance Analysis Agent" },
    { name: "accrual_agent", display: "Accrual Verification Agent" },
    { name: "cash_recon_agent", display: "Cash Flow Reconciliation Agent" },
    { name: "intercompany_agent", display: "Intercompany Elimination Agent" },
    { name: "consolidation_agent", display: "Consolidation Agent" },
    { name: "reporting_agent", display: "Reporting & Communication Agent" },
  ];

  const sampleLogs = [
    { agentName: "orchestrator_agent", agentDisplayName: "Orchestrator Agent", action: "started", message: "🚀 Month-end close initiated for 8 portfolio companies (2026-01)", severity: "info" },
    { agentName: "trial_balance_agent", agentDisplayName: "Trial Balance Validator", companyId: "precisionmfg_inc", companyName: "PrecisionMfg Inc", action: "completed", message: "Trial balance validated. Debits: $54.2M = Credits: $54.2M ✓ | 1 miscategorization found", severity: "success" },
    { agentName: "variance_agent", agentDisplayName: "Variance Analysis Agent", companyId: "techforge_saas", companyName: "TechForge SaaS", action: "variance_found", message: "Revenue: Actual $3.92M vs Budget $3.32M | Variance: +18.1% [HIGH]", severity: "warning" },
    { agentName: "accrual_agent", agentDisplayName: "Accrual Verification Agent", companyId: "techforge_saas", companyName: "TechForge SaaS", action: "missing_accrual", message: "⚠️ Missing year-end bonus accrual. Expected ~$280,000 based on headcount × bonus plan", severity: "warning" },
    { agentName: "cash_recon_agent", agentDisplayName: "Cash Flow Reconciliation Agent", companyId: "logisticspro", companyName: "LogisticsPro", action: "unreconciled", message: "🚨 Cash reconciliation difference: $52,400. Missing bank cutoff statement for Dec 31", severity: "error" },
    { agentName: "trial_balance_agent", agentDisplayName: "Trial Balance Validator", companyId: "retailco", companyName: "RetailCo", action: "completed", message: "Trial balance validated. 35 locations consolidated. All debits = credits ✓", severity: "success" },
    { agentName: "intercompany_agent", agentDisplayName: "Intercompany Elimination Agent", action: "elimination_entry", message: "Eliminated: IndustrialSupply Co → PrecisionMfg Inc | Raw materials supply | $128,750", severity: "success" },
    { agentName: "consolidation_agent", agentDisplayName: "Consolidation Agent", action: "consolidation_summary", message: "Consolidated P&L: Revenue $59.2M | EBITDA $14.8M (24.9% margin) | 8 entities", severity: "success" },
    { agentName: "reporting_agent", agentDisplayName: "Reporting & Communication Agent", action: "executive_summary", message: "Executive Summary dispatched to Apex Capital partners. Board package prepared.", severity: "success" },
    { agentName: "variance_agent", agentDisplayName: "Variance Analysis Agent", companyId: "precisionmfg_inc", companyName: "PrecisionMfg Inc", action: "variance_found", message: "COGS: Actual $6.12M vs Budget $5.02M | Variance: +21.9% [CRITICAL] - raw material cost spike", severity: "warning" },
    { agentName: "revenue_agent", agentDisplayName: "Revenue Recognition Agent", companyId: "techforge_saas", companyName: "TechForge SaaS", action: "revenue_timing_issue", message: "⚠️ Revenue 18% above budget - investigating potential Q2 license renewal pull-forward", severity: "warning" },
    { agentName: "expense_agent", agentDisplayName: "Expense Categorization Agent", companyId: "precisionmfg_inc", companyName: "PrecisionMfg Inc", action: "reclassification_needed", message: "Reclassify 'Marketing Expense (MISCLASSIFIED)' from COGS → Marketing Expense (account 5000)", severity: "warning" },
  ];

  // Add timestamps spread over past hour
  const now = new Date();
  return sampleLogs.map((log, i) => ({
    ...log,
    period: "2026-01",
    timestamp: new Date(now.getTime() - (sampleLogs.length - i) * 4 * 60000),
  }));
}

async function seed() {
  console.log("🌱 Seeding Apex Capital Partners data...");

  // Clear existing data
  await db.delete(agentLogsTable);
  await db.delete(intercompanyTable);
  await db.delete(issuesTable);
  await db.delete(variancesTable);
  await db.delete(workflowsTable);
  await db.delete(financialsTable);
  await db.delete(trialBalancesTable);
  await db.delete(companiesTable);

  console.log("✓ Cleared existing data");

  // Seed companies
  for (const c of COMPANIES) {
    await db.insert(companiesTable).values({
      id: c.id, name: c.name, industry: c.industry,
      revenueAnnual: String(c.revenueAnnual), employees: c.employees,
      grossMargin: String(c.grossMargin), growthRate: String(c.growthRate),
      hasInventory: String(c.hasInventory), currentPeriod: "2026-01",
    });
  }
  console.log(`✓ Seeded ${COMPANIES.length} companies`);

  // Seed financials and trial balances for all periods
  for (const period of PERIODS) {
    for (const company of COMPANIES) {
      const fin = genFinancials(company, period);
      await db.insert(financialsTable).values(fin);

      const tb = genTrialBalance(company, period);
      for (const entry of tb) {
        await db.insert(trialBalancesTable).values(entry);
      }
    }
  }
  console.log(`✓ Seeded financials and trial balances for ${PERIODS.length} periods × ${COMPANIES.length} companies`);

  // Seed intercompany transactions
  const icTransactions = genIntercompanyTransactions();
  for (const txn of icTransactions) {
    await db.insert(intercompanyTable).values(txn);
  }
  console.log(`✓ Seeded ${icTransactions.length} intercompany transactions`);

  // Seed workflow states
  const workflows = genWorkflowStates();
  for (const wf of workflows) {
    await db.insert(workflowsTable).values({
      companyId: wf.companyId, companyName: wf.companyName, period: wf.period,
      status: wf.status, progress: String(wf.progress), currentStep: wf.currentStep,
      completedSteps: wf.completedSteps, blockedReason: wf.blockedReason,
    });
  }
  console.log(`✓ Seeded ${workflows.length} workflow states`);

  // Seed issues
  const issues = genIssues();
  for (const issue of issues) {
    await db.insert(issuesTable).values(issue);
  }
  console.log(`✓ Seeded ${issues.length} issues`);

  // Seed agent logs
  const logs = genAgentLogs();
  for (const log of logs) {
    await db.insert(agentLogsTable).values({
      agentName: log.agentName, agentDisplayName: log.agentDisplayName,
      companyId: log.companyId, companyName: log.companyName,
      period: log.period, action: log.action, message: log.message,
      severity: log.severity as "info" | "warning" | "error" | "success",
      timestamp: log.timestamp,
    });
  }
  console.log(`✓ Seeded ${logs.length} agent log entries`);

  console.log("✅ Database seeding complete!");
}

seed().catch(console.error);
