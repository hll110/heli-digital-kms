import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  diagnosisSessions,
  diagnosisResults,
  knowledgeItems,
} from "@db/schema";
import { eq, desc, and, like, or, sql } from "drizzle-orm";

export const diagnosisRouter = createRouter({
  // 创建诊断会话
  createSession: authedQuery
    .input(
      z.object({
        symptom: z.string().min(2).max(2000),
        heliModel: z.string().optional(),
        subsystem: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = getDb();

      // 创建会话
      const sessionResult = await db.insert(diagnosisSessions).values({
        userId: ctx.user.id,
        symptom: input.symptom,
        heliModel: input.heliModel,
        subsystem: input.subsystem,
        status: "active",
      });

      const sessionId = Number(sessionResult[0].insertId);

      // 执行RAG诊断流程
      const diagnosis = await performDiagnosis(db, input);

      // 存储诊断结果
      for (let i = 0; i < diagnosis.causes.length; i++) {
        const cause = diagnosis.causes[i];
        await db.insert(diagnosisResults).values({
          sessionId,
          cause: cause.cause,
          description: cause.description,
          confidence: cause.confidence,
          steps: cause.steps,
          safetyNotes: cause.safetyNotes,
          toolsMaterials: cause.toolsMaterials,
          estimatedHours: cause.estimatedHours,
          references: cause.references,
          rank: i + 1,
        });
      }

      // 更新会话状态
      await db
        .update(diagnosisSessions)
        .set({
          status: "completed",
          overallConfidence: diagnosis.overallConfidence as "high" | "medium" | "low",
        })
        .where(eq(diagnosisSessions.id, sessionId));

      // 获取完整的诊断结果
      const results = await db
        .select()
        .from(diagnosisResults)
        .where(eq(diagnosisResults.sessionId, sessionId))
        .orderBy(diagnosisResults.rank);

      return {
        sessionId,
        symptom: input.symptom,
        heliModel: input.heliModel,
        subsystem: input.subsystem,
        overallConfidence: diagnosis.overallConfidence,
        results,
        suggestions: diagnosis.suggestions,
      };
    }),

  // 获取诊断会话列表
  listSessions: authedQuery
    .input(
      z
        .object({
          page: z.number().min(1).default(1),
          pageSize: z.number().min(1).max(20).default(10),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const page = input?.page || 1;
      const pageSize = input?.pageSize || 10;
      const offset = (page - 1) * pageSize;

      const sessions = await db
        .select()
        .from(diagnosisSessions)
        .where(eq(diagnosisSessions.userId, ctx.user.id))
        .orderBy(desc(diagnosisSessions.createdAt))
        .limit(pageSize)
        .offset(offset);

      const countResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(diagnosisSessions)
        .where(eq(diagnosisSessions.userId, ctx.user.id));

      const total = Number(countResult[0]?.count || 0);

      return {
        sessions,
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      };
    }),

  // 获取诊断会话详情
  getSession: authedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = getDb();

      const session = await db
        .select()
        .from(diagnosisSessions)
        .where(
          and(
            eq(diagnosisSessions.id, input.id),
            eq(diagnosisSessions.userId, ctx.user.id)
          )
        )
        .limit(1);

      if (session.length === 0) {
        return null;
      }

      const results = await db
        .select()
        .from(diagnosisResults)
        .where(eq(diagnosisResults.sessionId, input.id))
        .orderBy(diagnosisResults.rank);

      return {
        session: session[0],
        results,
      };
    }),

  // 提交诊断反馈
  submitFeedback: authedQuery
    .input(
      z.object({
        resultId: z.number(),
        rating: z.enum(["useful", "useless", "partially"]),
        comment: z.string().max(1000).optional(),
        correctCause: z.string().max(500).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      await db
        .update(diagnosisResults)
        .set({
          feedbackRating: input.rating,
          feedbackComment: input.comment || null,
        })
        .where(eq(diagnosisResults.id, input.resultId));

      return { success: true };
    }),
});

// 模拟RAG诊断流程
async function performDiagnosis(
  db: ReturnType<typeof getDb>,
  input: { symptom: string; heliModel?: string; subsystem?: string }
) {
  // 1. 知识检索 - 从知识库检索相关内容
  const searchTerm = `%${input.symptom}%`;
  const conditions = [
    or(
      like(knowledgeItems.content, searchTerm),
      like(knowledgeItems.title, searchTerm),
      like(knowledgeItems.summary, searchTerm)
    ),
    eq(knowledgeItems.status, "approved"),
  ];

  if (input.heliModel) {
    conditions.push(
      or(
        eq(knowledgeItems.heliModel, input.heliModel),
        isNull(knowledgeItems.heliModel)
      )
    );
  }
  if (input.subsystem) {
    conditions.push(
      or(
        eq(knowledgeItems.subsystem, input.subsystem),
        isNull(knowledgeItems.subsystem)
      )
    );
  }

  const relatedKnowledge = await db
    .select()
    .from(knowledgeItems)
    .where(and(...conditions))
    .limit(10);

  // 2. 基于检索结果生成诊断（模拟LLM推理）
  const symptom = input.symptom.toLowerCase();

  // 预定义的故障诊断知识库（模拟领域知识）
  const faultDatabase: Record<
    string,
    {
      causes: Array<{
        cause: string;
        description: string;
        confidence: "high" | "medium" | "low";
        steps: string[];
        safetyNotes: string;
        toolsMaterials: string[];
        estimatedHours: string;
        references: Array<{ doc: string; page?: number; section?: string }>;
      }>;
      suggestions: string[];
    }
  > = {
    滑油: {
      causes: [
        {
          cause: "滑油散热器堵塞",
          description:
            "散热器内部油道因油泥堆积或杂质堵塞，导致滑油散热效率下降，温度持续升高。",
          confidence: "high",
          steps: [
            "检查散热器外观有无变形、损伤",
            "拆检散热器，用清洁溶剂冲洗油道",
            "检查散热器进出口压力差，确认堵塞程度",
            "必要时更换散热器芯子",
            "复装后检查密封性，进行试运转",
          ],
          safetyNotes:
            "注意高温滑油烫伤风险；拆卸前确保系统已完全泄压并冷却至室温。",
          toolsMaterials: [
            "力矩扳手",
            "清洁溶剂",
            "密封垫片",
            "滑油",
            "压力测试设备",
          ],
          estimatedHours: "4-6小时",
          references: [
            { doc: "H-225维护手册", page: 245, section: "Chapter 5.3" },
            { doc: "主减速器维护规程", section: "SOP-MGB-003" },
          ],
        },
        {
          cause: "滑油量不足或滑油变质",
          description:
            "滑油液面低于最低刻度或滑油氧化变质，导致润滑和散热性能下降。",
          confidence: "medium",
          steps: [
            "检查滑油箱液面，确认是否在正常范围",
            "取样进行滑油理化性能检测",
            "如液面不足，补充同型号滑油至标准液面",
            "如滑油变质，彻底更换滑油并清洗滑油系统",
            "检查滑油消耗率，排查泄漏点",
          ],
          safetyNotes: "严禁不同型号滑油混用；废滑油按环保要求收集处理。",
          toolsMaterials: ["滑油", "取样瓶", "检测试纸", "漏斗", "收集桶"],
          estimatedHours: "2-3小时",
          references: [
            { doc: "H-225维护手册", page: 230, section: "Chapter 5.1" },
          ],
        },
        {
          cause: "滑油温度传感器故障",
          description:
            "温度传感器或其线路故障，导致误报高温，实际滑油温度正常。",
          confidence: "low",
          steps: [
            "检查传感器连接器有无松动、腐蚀",
            "对比驾驶舱显示与红外测温仪实测温度",
            "检查传感器电阻值是否在标定范围内",
            "必要时更换温度传感器",
            "校准温度显示系统",
          ],
          safetyNotes: "断电后再进行传感器线路检查，防止短路。",
          toolsMaterials: ["万用表", "红外测温仪", "传感器", "连接器"],
          estimatedHours: "1-2小时",
          references: [
            { doc: "电气系统维护手册", page: 112, section: "Chapter 3.2" },
          ],
        },
      ],
      suggestions: [
        "请问滑油温度具体是多少℃？",
        "是否伴随滑油压力异常？",
        "故障发生在什么飞行阶段？",
      ],
    },
    液压: {
      causes: [
        {
          cause: "液压泵磨损或内部泄漏",
          description:
            "液压泵内部零件磨损，导致容积效率下降，输出压力不足。",
          confidence: "high",
          steps: [
            "检查液压泵驱动轴有无异常振动或异响",
            "测量液压泵出口压力，对比标准值",
            "检查壳体回油管路有无异常流量",
            "拆检液压泵，检查配流盘、柱塞组件磨损情况",
            "更换磨损超标零件或整体更换液压泵",
          ],
          safetyNotes:
            "液压系统高压危险，泄压后再操作；注意液压油喷射伤害眼睛和皮肤。",
          toolsMaterials: [
            "压力表",
            "液压泵",
            "密封件",
            "液压油",
            "流量计",
          ],
          estimatedHours: "6-8小时",
          references: [
            { doc: "液压系统维护手册", page: 178, section: "Chapter 4.2" },
          ],
        },
        {
          cause: "液压油滤堵塞",
          description:
            "回油滤或高压滤堵塞，导致液压油流动阻力增大，系统压力建立缓慢。",
          confidence: "medium",
          steps: [
            "检查油滤压差指示器是否弹出",
            "拆下油滤，检查滤芯污染程度",
            "更换堵塞的油滤滤芯",
            "取样分析液压油污染度",
            "检查系统有无金属屑，判断磨损来源",
          ],
          safetyNotes: "系统必须完全泄压后再拆卸油滤。",
          toolsMaterials: ["滤芯", "液压油", "取样瓶", "扳手"],
          estimatedHours: "1-2小时",
          references: [
            { doc: "液压系统维护手册", page: 165, section: "Chapter 4.1" },
          ],
        },
      ],
      suggestions: [
        "请问液压压力具体数值是多少？",
        "是哪个子系统出现压力异常？",
        "是否有液压油泄漏痕迹？",
      ],
    },
    发动机: {
      causes: [
        {
          cause: "启动机扭矩不足",
          description:
            "启动机内部碳刷磨损或电机老化，导致输出扭矩不足，无法带动发动机至点火转速。",
          confidence: "high",
          steps: [
            "检查启动机电源电压是否达标",
            "测量启动机空载和负载电流",
            "检查启动机齿轮啮合情况",
            "拆检启动机，更换碳刷或轴承",
            "复装后执行启动测试",
          ],
          safetyNotes: "确保启动测试区域通风良好，消防设备就位。",
          toolsMaterials: ["万用表", "电流钳", "碳刷", "轴承", "润滑脂"],
          estimatedHours: "3-5小时",
          references: [
            { doc: "发动机维护手册", page: 312, section: "Chapter 6.4" },
          ],
        },
        {
          cause: "燃油系统进气或供油不畅",
          description:
            "燃油管路存在空气进入点，或燃油滤堵塞，导致供油不稳定。",
          confidence: "medium",
          steps: [
            "检查燃油箱液面和通气系统",
            "检查燃油滤压差和污染状况",
            "检查燃油管路接头密封性",
            "排除燃油系统空气",
            "必要时更换燃油滤",
          ],
          safetyNotes: "燃油作业区域严禁明火，做好防静电措施。",
          toolsMaterials: [
            "燃油滤",
            "密封胶带",
            "接油盘",
            "检测试剂",
          ],
          estimatedHours: "2-4小时",
          references: [
            { doc: "燃油系统维护手册", page: 88, section: "Chapter 2.3" },
          ],
        },
      ],
      suggestions: [
        "请问发动机型号是什么？",
        "启动时有无异响或异常烟雾？",
        "燃油液面是否正常？",
      ],
    },
    传动: {
      causes: [
        {
          cause: "传动轴万向节磨损",
          description:
            "万向节十字轴或轴承套磨损，导致传动间隙增大，产生振动。",
          confidence: "high",
          steps: [
            "检查万向节外观有无裂纹、变形",
            "测量万向节间隙，对比标准值",
            "检查轴承有无异常磨损或点蚀",
            "更换磨损超标的万向节组件",
            "重新平衡传动轴系",
          ],
          safetyNotes: "注意旋转部件，确保发动机停车并锁定。",
          toolsMaterials: [
            "万向节",
            "轴承",
            "千分表",
            "平衡机",
            "力矩扳手",
          ],
          estimatedHours: "5-7小时",
          references: [
            { doc: "传动系统维护手册", page: 156, section: "Chapter 3.5" },
          ],
        },
      ],
      suggestions: [
        "请问振动频率与转速是否相关？",
        "振动发生在哪个方向？",
        "是否伴随异常噪声？",
      ],
    },
    飞控: {
      causes: [
        {
          cause: "伺服作动器内泄漏",
          description:
            "作动器内部密封件老化，导致液压内泄漏，响应速度下降。",
          confidence: "high",
          steps: [
            "检查作动器外观有无渗漏",
            "测量作动器空载和负载响应时间",
            "检查伺服阀性能参数",
            "更换作动器密封件或整体更换",
            "校准飞控系统增益",
          ],
          safetyNotes:
            "飞控系统维护后必须进行完整的地面通电检查和操纵测试。",
          toolsMaterials: [
            "密封套件",
            "液压测试台",
            "校准设备",
            "伺服阀",
          ],
          estimatedHours: "4-6小时",
          references: [
            { doc: "飞控系统维护手册", page: 203, section: "Chapter 4.4" },
          ],
        },
      ],
      suggestions: [
        "请问是俯仰、横滚还是偏航通道异常？",
        "响应迟缓发生在什么飞行状态？",
        "液压系统其他用户是否正常？",
      ],
    },
    电气: {
      causes: [
        {
          cause: "发电机输出电压不稳定",
          description:
            "发电机调压器故障或碳刷磨损，导致输出电压波动，电气系统工作异常。",
          confidence: "high",
          steps: [
            "检查发电机输出电压波形",
            "测量调压器控制信号",
            "检查碳刷磨损程度和接触压力",
            "更换调压器或碳刷",
            "进行负载试验验证",
          ],
          safetyNotes:
            "高压电气作业必须由持证人员执行，穿戴绝缘防护用品。",
          toolsMaterials: [
            "万用表",
            "示波器",
            "碳刷",
            "调压器",
            "绝缘手套",
          ],
          estimatedHours: "3-4小时",
          references: [
            { doc: "电气系统维护手册", page: 145, section: "Chapter 3.6" },
          ],
        },
      ],
      suggestions: [
        "请问是哪个汇流条电压异常？",
        "是否伴随警告灯或故障旗？",
        "故障是否具有间歇性？",
      ],
    },
  };

  // 匹配故障关键词
  let matchedKey = "滑油";
  for (const key of Object.keys(faultDatabase)) {
    if (symptom.includes(key)) {
      matchedKey = key;
      break;
    }
  }

  const matchedData = faultDatabase[matchedKey] || {
    causes: [
      {
        cause: "未识别的故障模式",
        description:
          "系统未检索到与该故障描述完全匹配的已知案例，建议进一步检查或咨询技术专家。",
        confidence: "low",
        steps: [
          "详细记录故障现象和发生条件",
          "查阅相关系统维护手册",
          "进行系统性排故检查",
          "必要时联系厂家技术支持",
        ],
        safetyNotes: "按手册要求执行所有安全检查项目。",
        toolsMaterials: ["维护手册", "基本工具套装", "检测仪器"],
        estimatedHours: "视情况而定",
        references: [{ doc: "通用排故指南", section: "GT-001" }],
      },
    ],
    suggestions: [
      "能否更详细地描述故障现象？",
      "故障是否与特定飞行状态相关？",
      "是否已有初步检查结果？",
    ],
  };

  // 基于检索到的知识计算整体置信度
  const confidenceScores = { high: 3, medium: 2, low: 1 };
  const totalScore = matchedData.causes.reduce(
    (sum, c) => sum + confidenceScores[c.confidence],
    0
  );
  const avgScore = totalScore / matchedData.causes.length;
  const overallConfidence =
    avgScore >= 2.5 ? "high" : avgScore >= 1.5 ? "medium" : "low";

  // 如果检索到相关文档，增强诊断依据
  if (relatedKnowledge.length > 0) {
    matchedData.causes.forEach((cause) => {
      const related = relatedKnowledge.find(
        (k) =>
          k.subsystem?.includes(input.subsystem || "") ||
          k.title?.includes(cause.cause.slice(0, 6))
      );
      if (related && !cause.references.find((r) => r.doc === related.sourceDoc)) {
        cause.references.push({
          doc: related.sourceDoc || related.title,
          page: related.pageNumber || undefined,
        });
      }
    });
  }

  return {
    causes: matchedData.causes,
    overallConfidence,
    suggestions: matchedData.suggestions,
  };
}

function isNull(column: any) {
  return sql`${column} IS NULL`;
}
