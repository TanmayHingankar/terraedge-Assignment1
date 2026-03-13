import { pgTable, text, numeric, integer, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const companiesTable = pgTable("companies", {
  id: varchar("id", { length: 100 }).primaryKey(),
  name: text("name").notNull(),
  industry: text("industry").notNull(),
  revenueAnnual: numeric("revenue_annual", { precision: 15, scale: 2 }).notNull(),
  employees: integer("employees").notNull(),
  grossMargin: numeric("gross_margin", { precision: 5, scale: 4 }).notNull(),
  growthRate: numeric("growth_rate", { precision: 5, scale: 4 }).notNull(),
  hasInventory: text("has_inventory").notNull().default("false"),
  currentPeriod: varchar("current_period", { length: 20 }).notNull().default("2026-01"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCompanySchema = createInsertSchema(companiesTable).omit({ createdAt: true });
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companiesTable.$inferSelect;
