import { z } from "zod";
import { createRouter, adminQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  knowledgeItems,
  knowledgeTags,
  knowledgeItemTags,
  knowledgeVersions,
} from "@db/schema";
import {
  eq,
  and,
  or,
  desc,
  like,
  sql,
} from "drizzle-orm";

export const knowledgeMgmtRouter = createRouter({
  // 知识列表（管理后台）
  list: adminQuery
    .input(
      z
        .object({
          page: z.number().min(1).default(1),
          pageSize: z.number().min(1).max(50).default(20),
          status: z.string().optional(),
          type: z.string().optional(),
          search: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const page = input?.page || 1;
      const pageSize = input?.pageSize || 20;
      const offset = (page - 1) * pageSize;

      const conditions = [];
      if (input?.status) {
        conditions.push(eq(knowledgeItems.status, input.status as any));
      }
      if (input?.type) {
        conditions.push(eq(knowledgeItems.type, input.type as any));
      }
      if (input?.search) {
        conditions.push(
          or(
            like(knowledgeItems.title, `%${input.search}%`),
            like(knowledgeItems.content, `%${input.search}%`)
          )
        );
      }

      const whereClause =
        conditions.length > 0 ? and(...conditions) : undefined;

      const items = await db
        .select({
          id: knowledgeItems.id,
          title: knowledgeItems.title,
          type: knowledgeItems.type,
          status: knowledgeItems.status,
          heliModel: knowledgeItems.heliModel,
          subsystem: knowledgeItems.subsystem,
          viewCount: knowledgeItems.viewCount,
          createdAt: knowledgeItems.createdAt,
          updatedAt: knowledgeItems.updatedAt,
          version: knowledgeItems.version,
        })
        .from(knowledgeItems)
        .where(whereClause)
        .orderBy(desc(knowledgeItems.updatedAt))
        .limit(pageSize)
        .offset(offset);

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(knowledgeItems)
        .where(whereClause);

      return {
        items,
        total: Number(countResult[0]?.count || 0),
        page,
        pageSize,
        totalPages: Math.ceil(Number(countResult[0]?.count || 0) / pageSize),
      };
    }),

  // 创建知识条目
  create: adminQuery
    .input(
      z.object({
        title: z.string().min(1).max(500),
        content: z.string().min(1),
        summary: z.string().optional(),
        type: z.enum(["manual", "case", "bulletin", "sop", "experience"]),
        source: z.string().optional(),
        sourceDoc: z.string().optional(),
        pageNumber: z.number().optional(),
        heliModel: z.string().optional(),
        subsystem: z.string().optional(),
        partNumber: z.string().optional(),
        tags: z.array(z.string()).optional(),
        status: z.enum(["draft", "pending", "approved", "rejected"]).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = getDb();

      const result = await db.insert(knowledgeItems).values({
        title: input.title,
        content: input.content,
        summary: input.summary,
        type: input.type,
        source: input.source,
        sourceDoc: input.sourceDoc,
        pageNumber: input.pageNumber,
        heliModel: input.heliModel,
        subsystem: input.subsystem,
        partNumber: input.partNumber,
        authorId: ctx.user.id,
        status: input.status || "approved",
      });

      const itemId = Number(result[0].insertId);

      // 处理标签
      if (input.tags && input.tags.length > 0) {
        for (const tagName of input.tags) {
          // 查找或创建标签
          let tag = await db
            .select()
            .from(knowledgeTags)
            .where(eq(knowledgeTags.name, tagName))
            .limit(1);

          let tagId: number;
          if (tag.length === 0) {
            const newTag = await db.insert(knowledgeTags).values({
              name: tagName,
            });
            tagId = Number(newTag[0].insertId);
          } else {
            tagId = tag[0].id;
          }

          await db.insert(knowledgeItemTags).values({
            itemId,
            tagId,
          });
        }
      }

      return { id: itemId, success: true };
    }),

  // 更新知识条目
  update: adminQuery
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).max(500).optional(),
        content: z.string().min(1).optional(),
        summary: z.string().optional(),
        type: z.enum(["manual", "case", "bulletin", "sop", "experience"]).optional(),
        source: z.string().optional(),
        sourceDoc: z.string().optional(),
        pageNumber: z.number().optional(),
        heliModel: z.string().optional(),
        subsystem: z.string().optional(),
        partNumber: z.string().optional(),
        status: z.enum(["draft", "pending", "approved", "rejected"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...data } = input;

      // 先获取原数据用于版本记录
      const original = await db
        .select()
        .from(knowledgeItems)
        .where(eq(knowledgeItems.id, id))
        .limit(1);

      if (original.length === 0) {
        throw new Error("Knowledge item not found");
      }

      // 创建版本记录
      await db.insert(knowledgeVersions).values({
        itemId: id,
        version: original[0].version || "V1.0",
        title: original[0].title,
        content: original[0].content,
        changeSummary: "更新知识内容",
        authorId: original[0].authorId,
      });

      // 更新主表
      await db
        .update(knowledgeItems)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(knowledgeItems.id, id));

      return { success: true };
    }),

  // 删除知识条目
  delete: adminQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .delete(knowledgeItems)
        .where(eq(knowledgeItems.id, input.id));
      return { success: true };
    }),

  // 审核知识
  approve: adminQuery
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["approved", "rejected"]),
        comment: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = getDb();

      await db
        .update(knowledgeItems)
        .set({
          status: input.status,
          approverId: ctx.user.id,
        })
        .where(eq(knowledgeItems.id, input.id));

      return { success: true };
    }),

  // 获取版本历史
  versions: adminQuery
    .input(z.object({ itemId: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();

      const versions = await db
        .select()
        .from(knowledgeVersions)
        .where(eq(knowledgeVersions.itemId, input.itemId))
        .orderBy(desc(knowledgeVersions.createdAt));

      return versions;
    }),

  // 标签管理
  tags: adminQuery.query(async () => {
    const db = getDb();
    const tags = await db
      .select({
        id: knowledgeTags.id,
        name: knowledgeTags.name,
        category: knowledgeTags.category,
        itemCount: sql<number>`(select count(*) from ${knowledgeItemTags} where ${knowledgeItemTags.tagId} = ${knowledgeTags.id})`,
      })
      .from(knowledgeTags)
      .orderBy(knowledgeTags.name);

    return tags;
  }),

  createTag: adminQuery
    .input(
      z.object({
        name: z.string().min(1).max(100),
        category: z.string().optional(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(knowledgeTags).values({
        name: input.name,
        category: input.category,
        description: input.description,
      });
      return { id: Number(result[0].insertId), success: true };
    }),
});
