import { pgTable, text, numeric, varchar, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const trialBalancesTable = pgTable("trial_balances", {
  id: serial("id").primaryKey(),
  companyId: varchar("company_id", { length: 100 }).notNull(),
  period: varchar("period", { length: 20 }).notNull(),
  accountCode: varchar("account_code", { length: 20 }).notNull(),
  accountName: text("account_name").notNull(),
  debit: numeric("debit", { precision: 15, scale: 2 }).notNull().default("0"),
  credit: numeric("credit", { precision: 15, scale: 2 }).notNull().default("0"),
  balance: numeric("balance", { precision: 15, scale: 2 }).notNull().default("0"),
  accountType: varchar("account_type", { length: 50 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTrialBalanceSchema = createInsertSchema(trialBalancesTable).omit({ id: true, createdAt: true });
export type InsertTrialBalance = z.infer<typeof insertTrialBalanceSchema>;
export type TrialBalance = typeof trialBalancesTable.$inferSelect;
