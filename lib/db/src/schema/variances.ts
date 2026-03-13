import { pgTable, text, numeric, varchar, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const variancesTable = pgTable("variances", {
  id: serial("id").primaryKey(),
  companyId: varchar("company_id", { length: 100 }).notNull(),
  period: varchar("period", { length: 20 }).notNull(),
  accountCode: varchar("account_code", { length: 20 }).notNull(),
  accountName: text("account_name").notNull(),
  actual: numeric("actual", { precision: 15, scale: 2 }).notNull(),
  budget: numeric("budget", { precision: 15, scale: 2 }).notNull(),
  priorPeriod: numeric("prior_period", { precision: 15, scale: 2 }).notNull().default("0"),
  varianceAmount: numeric("variance_amount", { precision: 15, scale: 2 }).notNull(),
  variancePct: numeric("variance_pct", { precision: 10, scale: 2 }).notNull(),
  materiality: varchar("materiality", { length: 20 }).notNull().default("low"),
  commentary: text("commentary"),
  recommendedAction: text("recommended_action"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertVarianceSchema = createInsertSchema(variancesTable).omit({ id: true, createdAt: true });
export type InsertVariance = z.infer<typeof insertVarianceSchema>;
export type Variance = typeof variancesTable.$inferSelect;
