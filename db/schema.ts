import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  bigint,
  int,
  json,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// 知识条目表
export const knowledgeItems = mysqlTable("knowledge_items", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 500 }).notNull(),
  content: text("content").notNull(),
  summary: text("summary"),
  type: mysqlEnum("type", [
    "manual",
    "case",
    "bulletin",
    "sop",
    "experience",
  ]).notNull(),
  source: varchar("source", { length: 255 }),
  sourceDoc: varchar("source_doc", { length: 255 }),
  pageNumber: int("page_number"),
  version: varchar("version", { length: 50 }).default("V1.0"),
  status: mysqlEnum("status", ["draft", "pending", "approved", "rejected"])
    .default("approved")
    .notNull(),
  heliModel: varchar("heli_model", { length: 100 }),
  subsystem: varchar("subsystem", { length: 100 }),
  partNumber: varchar("part_number", { length: 100 }),
  authorId: bigint("author_id", { mode: "number", unsigned: true }),
  approverId: bigint("approver_id", { mode: "number", unsigned: true }),
  viewCount: int("view_count").default(0),
  searchCount: int("search_count").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  effectiveDate: timestamp("effective_date"),
  expireDate: timestamp("expire_date"),
}, (table) => [
  index("idx_type").on(table.type),
  index("idx_status").on(table.status),
  index("idx_heli_model").on(table.heliModel),
  index("idx_subsystem").on(table.subsystem),
  index("idx_created_at").on(table.createdAt),
]);

export type KnowledgeItem = typeof knowledgeItems.$inferSelect;
export type InsertKnowledgeItem = typeof knowledgeItems.$inferInsert;

// 知识标签表
export const knowledgeTags = mysqlTable("knowledge_tags", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  category: varchar("category", { length: 100 }),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type KnowledgeTag = typeof knowledgeTags.$inferSelect;

// 知识条目标签关联表
export const knowledgeItemTags = mysqlTable(
  "knowledge_item_tags",
  {
    id: serial("id").primaryKey(),
    itemId: bigint("item_id", { mode: "number", unsigned: true })
      .notNull()
      .references(() => knowledgeItems.id, { onDelete: "cascade" }),
    tagId: bigint("tag_id", { mode: "number", unsigned: true })
      .notNull()
      .references(() => knowledgeTags.id, { onDelete: "cascade" }),
  },
  (table) => [uniqueIndex("idx_item_tag").on(table.itemId, table.tagId)]
);

// 诊断会话表
export const diagnosisSessions = mysqlTable("diagnosis_sessions", {
  id: serial("id").primaryKey(),
  userId: bigint("user_id", { mode: "number", unsigned: true })
    .notNull()
    .references(() => users.id),
  symptom: text("symptom").notNull(),
  heliModel: varchar("heli_model", { length: 100 }),
  subsystem: varchar("subsystem", { length: 100 }),
  status: mysqlEnum("status", ["active", "completed", "closed"])
    .default("active")
    .notNull(),
  overallConfidence: mysqlEnum("overall_confidence", ["high", "medium", "low"]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type DiagnosisSession = typeof diagnosisSessions.$inferSelect;

// 诊断结果表
export const diagnosisResults = mysqlTable("diagnosis_results", {
  id: serial("id").primaryKey(),
  sessionId: bigint("session_id", { mode: "number", unsigned: true })
    .notNull()
    .references(() => diagnosisSessions.id, { onDelete: "cascade" }),
  cause: text("cause").notNull(),
  description: text("description"),
  confidence: mysqlEnum("confidence", ["high", "medium", "low"]).notNull(),
  steps: json("steps").$type<string[]>(),
  safetyNotes: text("safety_notes"),
  toolsMaterials: json("tools_materials").$type<string[]>(),
  estimatedHours: varchar("estimated_hours", { length: 50 }),
  references: json("references").$type<
    { doc: string; page?: number; section?: string }[]
  >(),
  rank: int("rank").notNull(),
  feedbackRating: mysqlEnum("feedback_rating", [
    "useful",
    "useless",
    "partially",
  ]),
  feedbackComment: text("feedback_comment"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type DiagnosisResult = typeof diagnosisResults.$inferSelect;

// 搜索日志表
export const searchLogs = mysqlTable("search_logs", {
  id: serial("id").primaryKey(),
  userId: bigint("user_id", { mode: "number", unsigned: true }).references(
    () => users.id
  ),
  query: text("query").notNull(),
  filters: json("filters").$type<Record<string, any>>(),
  resultCount: int("result_count").default(0),
  responseTimeMs: int("response_time_ms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 知识图谱实体表
export const knowledgeEntities = mysqlTable(
  "knowledge_entities",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    type: mysqlEnum("type", [
      "aircraft_model",
      "subsystem",
      "part",
      "fault_symptom",
      "fault_cause",
      "repair_action",
      "tool_material",
      "tech_doc",
    ]).notNull(),
    properties: json("properties").$type<Record<string, any>>(),
    description: text("description"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("idx_entity_type").on(table.type),
    uniqueIndex("idx_entity_name_type").on(table.name, table.type),
  ]
);

export type KnowledgeEntity = typeof knowledgeEntities.$inferSelect;

// 知识图谱实体关系表
export const entityRelations = mysqlTable(
  "entity_relations",
  {
    id: serial("id").primaryKey(),
    sourceId: bigint("source_id", { mode: "number", unsigned: true })
      .notNull()
      .references(() => knowledgeEntities.id, { onDelete: "cascade" }),
    targetId: bigint("target_id", { mode: "number", unsigned: true })
      .notNull()
      .references(() => knowledgeEntities.id, { onDelete: "cascade" }),
    relationType: mysqlEnum("relation_type", [
      "causes",
      "solves",
      "belongs_to",
      "references",
      "depends_on",
      "similar_to",
    ]).notNull(),
    properties: json("properties").$type<Record<string, any>>(),
    confidence: int("confidence").default(100),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("idx_relation_type").on(table.relationType),
    index("idx_source").on(table.sourceId),
    index("idx_target").on(table.targetId),
  ]
);

export type EntityRelation = typeof entityRelations.$inferSelect;

// 知识版本历史表
export const knowledgeVersions = mysqlTable("knowledge_versions", {
  id: serial("id").primaryKey(),
  itemId: bigint("item_id", { mode: "number", unsigned: true })
    .notNull()
    .references(() => knowledgeItems.id, { onDelete: "cascade" }),
  version: varchar("version", { length: 50 }).notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  content: text("content").notNull(),
  changeSummary: text("change_summary"),
  authorId: bigint("author_id", { mode: "number", unsigned: true }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
