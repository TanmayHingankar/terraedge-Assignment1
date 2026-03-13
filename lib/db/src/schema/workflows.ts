import { pgTable, text, numeric, varchar, serial, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const workflowsTable = pgTable("workflows", {
  id: serial("id").primaryKey(),
  companyId: varchar("company_id", { length: 100 }).notNull(),
  companyName: text("company_name").notNull(),
  period: varchar("period", { length: 20 }).notNull(),
  status: varchar("status", { length: 50 }).notNull().default("pending"),
  progress: numeric("progress", { precision: 5, scale: 2 }).notNull().default("0"),
  currentStep: text("current_step").notNull().default(""),
  completedSteps: json("completed_steps").$type<string[]>().notNull().default([]),
  blockedReason: text("blocked_reason"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertWorkflowSchema = createInsertSchema(workflowsTable).omit({ id: true, createdAt: true });
export type InsertWorkflow = z.infer<typeof insertWorkflowSchema>;
export type Workflow = typeof workflowsTable.$inferSelect;
