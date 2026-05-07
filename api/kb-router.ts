import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  knowledgeItems,
  knowledgeTags,
  knowledgeItemTags,
  searchLogs,
  knowledgeEntities,
  entityRelations,
} from "@db/schema";
import { eq, and, like, or, desc, sql, isNotNull } from "drizzle-orm";

export const kbRouter = createRouter({
  // 自然语言搜索知识
  search: publicQuery
    .input(
      z.object({
        query: z.string().min(1).max(1000),
        filters: z
          .object({
            type: z.string().optional(),
            heliModel: z.string().optional(),
            subsystem: z.string().optional(),
            dateFrom: z.string().optional(),
            dateTo: z.string().optional(),
          })
          .optional(),
        page: z.number().min(1).default(1),
        pageSize: z.number().min(1).max(50).default(10),
      })
    )
    .query(async ({ input, ctx }) => {
      const startTime = Date.now();
      const db = getDb();
      const offset = (input.page - 1) * input.pageSize;

      // 构建过滤条件
      const conditions = [];
      if (input.filters?.type) {
        conditions.push(eq(knowledgeItems.type, input.filters.type as any));
      }
      if (input.filters?.heliModel) {
        conditions.push(
          eq(knowledgeItems.heliModel, input.filters.heliModel)
        );
      }
      if (input.filters?.subsystem) {
        conditions.push(
          eq(knowledgeItems.subsystem, input.filters.subsystem)
        );
      }
      if (input.filters?.dateFrom) {
        conditions.push(
          sql`${knowledgeItems.createdAt} >= ${new Date(input.filters.dateFrom)}`
        );
      }
      if (input.filters?.dateTo) {
        conditions.push(
          sql`${knowledgeItems.createdAt} <= ${new Date(input.filters.dateTo)}`
        );
      }
      conditions.push(eq(knowledgeItems.status, "approved"));

      // 语义相似度搜索（简化版：关键词匹配 + 内容匹配）
      const searchTerm = `%${input.query}%`;
      const searchCondition = or(
        like(knowledgeItems.title, searchTerm),
        like(knowledgeItems.content, searchTerm),
        like(knowledgeItems.summary, searchTerm)
      );

      const whereClause =
        conditions.length > 0
          ? and(searchCondition, ...conditions)
          : searchCondition;

      // 执行查询
      const results = await db
        .select()
        .from(knowledgeItems)
        .where(whereClause)
        .orderBy(desc(knowledgeItems.searchCount), desc(knowledgeItems.createdAt))
        .limit(input.pageSize)
        .offset(offset);

      // 获取总数
      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(knowledgeItems)
        .where(whereClause);
      const total = Number(countResult[0]?.count || 0);

      // 记录搜索日志
      if (ctx.user) {
        await db.insert(searchLogs).values({
          userId: ctx.user.id,
          query: input.query,
          filters: input.filters,
          resultCount: results.length,
          responseTimeMs: Date.now() - startTime,
        });
      }

      // 模拟相关度评分
      const scoredResults = results.map((item) => {
        const titleMatch = item.title?.includes(input.query) ? 0.3 : 0;
        const contentMatch = item.content?.includes(input.query) ? 0.2 : 0;
        const summaryMatch = item.summary?.includes(input.query) ? 0.25 : 0;
        const score = Math.min(0.95, 0.25 + titleMatch + contentMatch + summaryMatch);
        return { ...item, relevanceScore: Number(score.toFixed(2)) };
      });

      scoredResults.sort((a, b) => b.relevanceScore - a.relevanceScore);

      // 生成推荐查询
      const suggestions = generateSuggestions(input.query);

      return {
        results: scoredResults,
        total,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: Math.ceil(total / input.pageSize),
        suggestions,
      };
    }),

  // 获取知识详情
  getById: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db
        .select()
        .from(knowledgeItems)
        .where(eq(knowledgeItems.id, input.id))
        .limit(1);

      if (result.length === 0) {
        return null;
      }

      // 更新浏览计数
      await db
        .update(knowledgeItems)
        .set({ viewCount: sql`${knowledgeItems.viewCount} + 1` })
        .where(eq(knowledgeItems.id, input.id));

      // 获取标签
      const tags = await db
        .select({
          id: knowledgeTags.id,
          name: knowledgeTags.name,
          category: knowledgeTags.category,
        })
        .from(knowledgeItemTags)
        .innerJoin(
          knowledgeTags,
          eq(knowledgeItemTags.tagId, knowledgeTags.id)
        )
        .where(eq(knowledgeItemTags.itemId, input.id));

      return {
        ...result[0],
        tags,
      };
    }),

  // 获取热门搜索关键词
  hotKeywords: publicQuery.query(async () => {
    const db = getDb();
    const logs = await db
      .select({
        query: searchLogs.query,
        count: sql<number>`count(*)`,
      })
      .from(searchLogs)
      .groupBy(searchLogs.query)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    return logs;
  }),

  // 获取筛选选项
  filterOptions: publicQuery.query(async () => {
    const db = getDb();

    const [types, models, subsystems] = await Promise.all([
      db
        .select({ type: knowledgeItems.type, count: sql<number>`count(*)` })
        .from(knowledgeItems)
        .groupBy(knowledgeItems.type),
      db
        .select({
          model: knowledgeItems.heliModel,
          count: sql<number>`count(*)`,
        })
        .from(knowledgeItems)
        .where(isNotNull(knowledgeItems.heliModel))
        .groupBy(knowledgeItems.heliModel),
      db
        .select({
          subsystem: knowledgeItems.subsystem,
          count: sql<number>`count(*)`,
        })
        .from(knowledgeItems)
        .where(isNotNull(knowledgeItems.subsystem))
        .groupBy(knowledgeItems.subsystem),
    ]);

    return {
      types: types.map((t) => ({ value: t.type, label: typeLabel(t.type), count: t.count })),
      models: models
        .filter((m): m is typeof m & { model: string } => m.model !== null)
        .map((m) => ({ value: m.model, label: m.model, count: m.count })),
      subsystems: subsystems
        .filter((s): s is typeof s & { subsystem: string } => s.subsystem !== null)
        .map((s) => ({ value: s.subsystem, label: s.subsystem, count: s.count })),
    };
  }),

  // 知识图谱查询 - 按实体ID获取关联
  graphQuery: publicQuery
    .input(z.object({ entityId: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();

      // 获取实体信息
      const entityResult = await db
        .select()
        .from(knowledgeEntities)
        .where(eq(knowledgeEntities.id, input.entityId))
        .limit(1);

      if (entityResult.length === 0) {
        return null;
      }

      // 获取关联关系
      const relations = await db
        .select({
          relationId: entityRelations.id,
          relationType: entityRelations.relationType,
          confidence: entityRelations.confidence,
          targetId: knowledgeEntities.id,
          targetName: knowledgeEntities.name,
          targetType: knowledgeEntities.type,
          targetProperties: knowledgeEntities.properties,
        })
        .from(entityRelations)
        .innerJoin(
          knowledgeEntities,
          eq(entityRelations.targetId, knowledgeEntities.id)
        )
        .where(eq(entityRelations.sourceId, input.entityId));

      // 反向关系
      const reverseRelations = await db
        .select({
          relationId: entityRelations.id,
          relationType: entityRelations.relationType,
          confidence: entityRelations.confidence,
          sourceId: knowledgeEntities.id,
          sourceName: knowledgeEntities.name,
          sourceType: knowledgeEntities.type,
          sourceProperties: knowledgeEntities.properties,
        })
        .from(entityRelations)
        .innerJoin(
          knowledgeEntities,
          eq(entityRelations.sourceId, knowledgeEntities.id)
        )
        .where(eq(entityRelations.targetId, input.entityId));

      return {
        entity: entityResult[0],
        relations,
        reverseRelations,
      };
    }),

  // 获取所有实体（用于图谱展示）
  graphEntities: publicQuery
    .input(
      z
        .object({
          type: z.string().optional(),
          search: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const conditions = [];

      if (input?.type) {
        conditions.push(eq(knowledgeEntities.type, input.type as any));
      }
      if (input?.search) {
        conditions.push(
          like(knowledgeEntities.name, `%${input.search}%`)
        );
      }

      const whereClause =
        conditions.length > 0 ? and(...conditions) : undefined;

      const entities = await db
        .select()
        .from(knowledgeEntities)
        .where(whereClause)
        .limit(200);

      return entities;
    }),

  // 获取所有关系（用于图谱展示）
  graphRelations: publicQuery.query(async () => {
    const db = getDb();
    const relations = await db
      .select({
        id: entityRelations.id,
        sourceId: entityRelations.sourceId,
        targetId: entityRelations.targetId,
        relationType: entityRelations.relationType,
        confidence: entityRelations.confidence,
      })
      .from(entityRelations)
      .limit(500);

    return relations;
  }),
});

function generateSuggestions(query: string) {
  const suggestions: string[] = [];
  
  const commonPatterns = [
    "主减速器滑油温度高",
    "液压系统压力异常",
    "发动机启动故障",
    "飞控系统响应迟缓",
    "燃油系统泄漏",
    "电气系统短路",
    "传动系统振动",
    "滑油散热器堵塞",
  ];

  for (const pattern of commonPatterns) {
    if (pattern.includes(query) || query.includes(pattern.slice(0, 4))) {
      suggestions.push(pattern);
      if (suggestions.length >= 3) break;
    }
  }

  return suggestions.slice(0, 3);
}

function typeLabel(type: string): string {
  const labels: Record<string, string> = {
    manual: "维修手册",
    case: "故障案例",
    bulletin: "技术通报",
    sop: "标准作业程序",
    experience: "专家经验",
  };
  return labels[type] || type;
}
