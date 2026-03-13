import { pgTable, text, numeric, varchar, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const financialsTable = pgTable("financials", {
  id: serial("id").primaryKey(),
  companyId: varchar("company_id", { length: 100 }).notNull(),
  period: varchar("period", { length: 20 }).notNull(),
  revenue: numeric("revenue", { precision: 15, scale: 2 }).notNull().default("0"),
  budgetRevenue: numeric("budget_revenue", { precision: 15, scale: 2 }).notNull().default("0"),
  priorRevenue: numeric("prior_revenue", { precision: 15, scale: 2 }).notNull().default("0"),
  cogs: numeric("cogs", { precision: 15, scale: 2 }).notNull().default("0"),
  budgetCogs: numeric("budget_cogs", { precision: 15, scale: 2 }).notNull().default("0"),
  grossProfit: numeric("gross_profit", { precision: 15, scale: 2 }).notNull().default("0"),
  budgetGrossProfit: numeric("budget_gross_profit", { precision: 15, scale: 2 }).notNull().default("0"),
  operatingExpenses: numeric("operating_expenses", { precision: 15, scale: 2 }).notNull().default("0"),
  budgetOpex: numeric("budget_opex", { precision: 15, scale: 2 }).notNull().default("0"),
  ebitda: numeric("ebitda", { precision: 15, scale: 2 }).notNull().default("0"),
  budgetEbitda: numeric("budget_ebitda", { precision: 15, scale: 2 }).notNull().default("0"),
  netIncome: numeric("net_income", { precision: 15, scale: 2 }).notNull().default("0"),
  cash: numeric("cash", { precision: 15, scale: 2 }).notNull().default("0"),
  accountsReceivable: numeric("accounts_receivable", { precision: 15, scale: 2 }).notNull().default("0"),
  inventory: numeric("inventory", { precision: 15, scale: 2 }).notNull().default("0"),
  totalAssets: numeric("total_assets", { precision: 15, scale: 2 }).notNull().default("0"),
  accountsPayable: numeric("accounts_payable", { precision: 15, scale: 2 }).notNull().default("0"),
  accruedExpenses: numeric("accrued_expenses", { precision: 15, scale: 2 }).notNull().default("0"),
  deferredRevenue: numeric("deferred_revenue", { precision: 15, scale: 2 }).notNull().default("0"),
  totalLiabilities: numeric("total_liabilities", { precision: 15, scale: 2 }).notNull().default("0"),
  equity: numeric("equity", { precision: 15, scale: 2 }).notNull().default("0"),
  operatingCashFlow: numeric("operating_cash_flow", { precision: 15, scale: 2 }).notNull().default("0"),
  investingCashFlow: numeric("investing_cash_flow", { precision: 15, scale: 2 }).notNull().default("0"),
  financingCashFlow: numeric("financing_cash_flow", { precision: 15, scale: 2 }).notNull().default("0"),
  netCashFlow: numeric("net_cash_flow", { precision: 15, scale: 2 }).notNull().default("0"),
  beginningCash: numeric("beginning_cash", { precision: 15, scale: 2 }).notNull().default("0"),
  endingCash: numeric("ending_cash", { precision: 15, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFinancialSchema = createInsertSchema(financialsTable).omit({ id: true, createdAt: true });
export type InsertFinancial = z.infer<typeof insertFinancialSchema>;
export type Financial = typeof financialsTable.$inferSelect;
