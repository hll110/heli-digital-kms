import { z } from "zod";
import { createRouter, adminQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  knowledgeItems,
  diagnosisSessions,
  diagnosisResults,
  searchLogs,
  users,
} from "@db/schema";
import { eq, sql, desc, gte } from "drizzle-orm";

export const statsRouter = createRouter({
  // 仪表盘统计数据
  dashboard: adminQuery.query(async () => {
    const db = getDb();

    const [
      knowledgeStats,
      diagnosisStats,
      searchStats,
      userStats,
      feedbackStats,
    ] = await Promise.all([
      // 知识库统计
      db
        .select({
          type: knowledgeItems.type,
          count: sql<number>`count(*)`,
        })
        .from(knowledgeItems)
        .groupBy(knowledgeItems.type),

      // 诊断统计
      db
        .select({
          total: sql<number>`count(*)`,
          completed: sql<number>`sum(case when ${diagnosisSessions.status} = 'completed' then 1 else 0 end)`,
          active: sql<number>`sum(case when ${diagnosisSessions.status} = 'active' then 1 else 0 end)`,
        })
        .from(diagnosisSessions),

      // 搜索统计（最近30天）
      db
        .select({
          total: sql<number>`count(*)`,
          avgResponseTime: sql<number>`avg(${searchLogs.responseTimeMs})`,
        })
        .from(searchLogs)
        .where(
          gte(
            searchLogs.createdAt,
            sql`DATE_SUB(NOW(), INTERVAL 30 DAY)`
          )
        ),

      // 用户统计
      db
        .select({
          total: sql<number>`count(*)`,
          adminCount: sql<number>`sum(case when ${users.role} = 'admin' then 1 else 0 end)`,
        })
        .from(users),

      // 反馈统计
      db
        .select({
          useful: sql<number>`sum(case when ${diagnosisResults.feedbackRating} = 'useful' then 1 else 0 end)`,
          useless: sql<number>`sum(case when ${diagnosisResults.feedbackRating} = 'useless' then 1 else 0 end)`,
          partially: sql<number>`sum(case when ${diagnosisResults.feedbackRating} = 'partially' then 1 else 0 end)`,
        })
        .from(diagnosisResults)
        .where(sql`${diagnosisResults.feedbackRating} is not null`),
    ]);

    // 热门搜索词
    const hotKeywords = await db
      .select({
        query: searchLogs.query,
        count: sql<number>`count(*)`,
      })
      .from(searchLogs)
      .groupBy(searchLogs.query)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    // 知识缺口分析（搜索无结果的关键词）
    const knowledgeGaps = await db
      .select({
        query: searchLogs.query,
        searchCount: sql<number>`count(*)`,
      })
      .from(searchLogs)
      .where(eq(searchLogs.resultCount, 0))
      .groupBy(searchLogs.query)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    // 最近活动
    const recentActivity = await db
      .select({
        id: diagnosisSessions.id,
        type: sql<string>`'diagnosis'`,
        description: diagnosisSessions.symptom,
        createdAt: diagnosisSessions.createdAt,
      })
      .from(diagnosisSessions)
      .orderBy(desc(diagnosisSessions.createdAt))
      .limit(5);

    return {
      knowledgeByType: knowledgeStats,
      diagnosis: diagnosisStats[0] || { total: 0, completed: 0, active: 0 },
      search: searchStats[0] || { total: 0, avgResponseTime: 0 },
      users: userStats[0] || { total: 0, adminCount: 0 },
      feedback: feedbackStats[0] || { useful: 0, useless: 0, partially: 0 },
      hotKeywords,
      knowledgeGaps,
      recentActivity,
    };
  }),

  // 知识库使用趋势
  knowledgeTrends: adminQuery
    .input(
      z
        .object({
          days: z.number().min(7).max(90).default(30),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const days = input?.days || 30;

      const trends = await db.execute(sql`
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as count,
          SUM(view_count) as views
        FROM ${knowledgeItems}
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL ${days} DAY)
        GROUP BY DATE(created_at)
        ORDER BY date
      `);

      return trends;
    }),

  // 诊断准确率统计
  diagnosisAccuracy: adminQuery.query(async () => {
    const db = getDb();

    const results = await db
      .select({
        confidence: diagnosisResults.confidence,
        usefulCount: sql<number>`sum(case when ${diagnosisResults.feedbackRating} = 'useful' then 1 else 0 end)`,
        totalCount: sql<number>`count(*)`,
      })
      .from(diagnosisResults)
      .where(sql`${diagnosisResults.feedbackRating} is not null`)
      .groupBy(diagnosisResults.confidence);

    return results;
  }),
});
