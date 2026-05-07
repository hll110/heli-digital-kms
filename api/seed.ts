import { getDb } from "./queries/connection";
import {
  knowledgeItems,
  knowledgeTags,
  knowledgeItemTags,
  knowledgeEntities,
  entityRelations,
} from "@db/schema";

let seeded = false;

export async function seedDatabase() {
  if (seeded) return;
  
  try {
    const db = getDb();
    
    // Check if already seeded
    const existing = await db.select().from(knowledgeItems).limit(1);
    if (existing.length > 0) {
      seeded = true;
      return;
    }

    console.log("Seeding database...");

    // Create tags
    const tagNames = [
      { name: "主减速器", category: "subsystem" },
      { name: "发动机", category: "subsystem" },
      { name: "液压系统", category: "subsystem" },
      { name: "飞控系统", category: "subsystem" },
      { name: "电气系统", category: "subsystem" },
      { name: "燃油系统", category: "subsystem" },
      { name: "传动系统", category: "subsystem" },
      { name: "滑油系统", category: "subsystem" },
      { name: "H-215", category: "model" },
      { name: "H-225", category: "model" },
      { name: "温度异常", category: "symptom" },
      { name: "压力异常", category: "symptom" },
      { name: "振动", category: "symptom" },
      { name: "噪声", category: "symptom" },
      { name: "泄漏", category: "symptom" },
    ];

    const tagIds: number[] = [];
    for (const tag of tagNames) {
      const result = await db.insert(knowledgeTags).values(tag);
      tagIds.push(Number(result[0].insertId));
    }

    // Create knowledge items
    const items = [
      {
        title: "H-225主减速器滑油系统维护手册",
        content: `主减速器滑油系统用于润滑和冷却主减速器内部齿轮及轴承。系统包括滑油箱、滑油泵、滑油滤、滑油散热器、滑油喷嘴及相关管路。\n\n正常工作参数：\n- 滑油温度：70℃ - 95℃\n- 滑油压力：2.5 - 4.5 bar\n- 滑油容量：约45升\n\n日常维护要求：\n1. 每次飞行后检查滑油液面\n2. 每50飞行小时检查滑油滤压差指示器\n3. 每100飞行小时取样进行理化性能检测\n4. 每200飞行小时更换滑油滤\n5. 每500飞行小时或6个月更换滑油\n\n常见故障及处理：\n- 滑油温度过高：检查散热器、滑油量、传感器\n- 滑油压力低：检查泵、滤、管路泄漏\n- 滑油消耗异常：检查各密封处有无渗漏`,
        summary: "H-225主减速器滑油系统维护参数、日常维护要求和常见故障处理",
        type: "manual" as const,
        source: "厂家技术资料",
        sourceDoc: "H-225-MM-005",
        heliModel: "H-225",
        subsystem: "主减速器",
        version: "V2.1",
        status: "approved" as const,
        viewCount: 156,
        searchCount: 42,
      },
      {
        title: "主减速器滑油温度高排故案例",
        content: `故障现象：某架H-225直升机主减速器滑油温度持续高于95℃，最高达到102℃。\n\n排故过程：\n1. 地面检查：确认滑油液面正常\n2. 散热器检查：发现散热器内部有大量油泥沉积\n3. 油滤检查：滑油滤压差指示器已弹出\n4. 滑油检测：取样发现滑油氧化变质\n5. 传感器校验：温度传感器合格\n\n故障原因：滑油长期未更换导致氧化变质，油泥堵塞散热器油道。\n\n处理措施：清洗散热器、更换滑油和滑油滤、冲洗管路。试运转后温度恢复正常。`,
        summary: "H-225主减速器滑油温度高的实际排故案例和处理措施",
        type: "case" as const,
        source: "维修现场记录",
        sourceDoc: "CASE-2024-008",
        heliModel: "H-225",
        subsystem: "主减速器",
        status: "approved" as const,
        viewCount: 89,
        searchCount: 67,
      },
      {
        title: "液压系统压力异常技术通报",
        content: `通报编号：TB-2024-012\n适用机型：H-215、H-225\n\n问题描述：部分直升机出现液压系统压力波动，压力在2.0-3.5bar之间波动。\n\n根本原因：液压泵调压器内部弹簧疲劳。\n\n建议措施：\n1. 飞行小时超1500小时的直升机检查调压器\n2. 测量压力稳定性，波动应小于±0.2bar\n3. 超标则更换调压器组件\n\n所需件号：调压器组件 P/N 350A27-1220-01`,
        summary: "关于H-215/H-225液压系统压力波动问题的技术通报",
        type: "bulletin" as const,
        source: "厂家技术通报",
        sourceDoc: "TB-2024-012",
        heliModel: "H-215,H-225",
        subsystem: "液压系统",
        status: "approved" as const,
        viewCount: 134,
        searchCount: 35,
      },
      {
        title: "发动机启动故障排故标准作业程序",
        content: `SOP编号：SOP-ENG-003\n\n排故流程：\n第一步：信息收集（记录故障现象、环境条件、电瓶电压、燃油液面）\n第二步：初步检查（启动开关、启动机齿轮、点火系统、燃油供油）\n第三步：分系统隔离检查\n- 电气系统：测量电压电流、检查碳刷\n- 燃油系统：检查油滤、油泵压力、喷嘴雾化\n- 机械系统：检查转动阻力、压气机叶片\n第四步：故障定位与修复\n第五步：验证测试（3次连续成功启动）\n\n安全注意事项：启动测试时消防设备就位、区域通风、人员远离旋翼。`,
        summary: "H-215/H-225发动机启动故障的标准排故作业程序",
        type: "sop" as const,
        source: "质量管理部",
        sourceDoc: "SOP-ENG-003",
        heliModel: "H-215,H-225",
        subsystem: "发动机",
        version: "V1.2",
        status: "approved" as const,
        viewCount: 203,
        searchCount: 78,
      },
      {
        title: "飞控系统伺服作动器响应迟缓故障处理经验",
        content: `专家：张工程师（高级技师，28年经验）\n\n故障现象：俯仰操纵杆响应存在明显延迟，约0.5秒。\n\n经验分析：此类故障多发生在雨季或高湿度环境后，伺服阀内部受潮导致阀芯运动阻力增大。\n\n处理经验：\n1. 拆下伺服阀\n2. 用无水乙醇清洗阀芯和阀套\n3. 低温烘干（40℃以下）\n4. 重新装配\n5. 通电测试\n\n这种方法处理过5架次，4架次恢复正常。`,
        summary: "资深技师关于飞控伺服作动器响应迟缓的处理经验",
        type: "experience" as const,
        source: "专家经验库",
        sourceDoc: "EXP-2024-003",
        heliModel: "H-225",
        subsystem: "飞控系统",
        status: "approved" as const,
        viewCount: 67,
        searchCount: 23,
      },
      {
        title: "H-215液压泵维护手册",
        content: `H-215液压泵为变量斜盘式轴向柱塞泵。\n\n技术参数：\n- 额定压力：210 bar\n- 额定流量：28 L/min\n- 驱动转速：3750 rpm\n\n维护周期：\n- 日常检查：泵体温度、异常噪声\n- 50飞行小时：检查进出口压力\n- 200飞行小时：检查壳体回油滤\n- 500飞行小时：检查斜盘角度传感器\n- 1000飞行小时：大修或更换\n\n常见故障：压力不足、噪声过大、回油温度高、变量响应慢`,
        summary: "H-215液压泵的技术参数、维护周期和常见故障",
        type: "manual" as const,
        source: "厂家技术资料",
        sourceDoc: "H-215-MM-008",
        heliModel: "H-215",
        subsystem: "液压系统",
        version: "V1.5",
        status: "approved" as const,
        viewCount: 112,
        searchCount: 31,
      },
      {
        title: "电气系统短路故障案例分析",
        content: `故障现象：主汇流条间歇性短路跳闸。\n\n排故过程：\n1. 绝缘检测：发动机舱电缆绝缘值0.2MΩ（标准≥10MΩ）\n2. 线路排查：发现电源线与金属支架摩擦，绝缘层破损\n3. 关联检查：同区域另有2处绝缘磨损隐患\n\n根本原因：线束固定卡箍松动，振动导致磨损。\n\n处理措施：更换电缆、整理线束、增加防磨套管。`,
        summary: "H-215电气系统间歇性短路故障的完整排故案例",
        type: "case" as const,
        source: "维修现场记录",
        sourceDoc: "CASE-2024-015",
        heliModel: "H-215",
        subsystem: "电气系统",
        status: "approved" as const,
        viewCount: 78,
        searchCount: 19,
      },
      {
        title: "燃油系统泄漏检查技术通报",
        content: `通报编号：TB-2024-009\n\n问题描述：燃油管路接头处微量渗漏，飞行中振动加剧导致燃油蒸汽积聚。\n\n检查要求：\n1. 所有燃油管路接头渗漏检查\n2. 自封接头密封圈状态\n3. 金属密封锥面检查\n4. 软管外层检查\n\n关键部位：燃油泵接头、燃油滤壳体、燃油喷嘴、通气系统。\n\n特别提醒：燃油蒸汽易燃易爆，检查区域严禁明火。`,
        summary: "关于燃油系统渗漏隐患检查的技术通报",
        type: "bulletin" as const,
        source: "厂家技术通报",
        sourceDoc: "TB-2024-009",
        heliModel: "H-215,H-225",
        subsystem: "燃油系统",
        status: "approved" as const,
        viewCount: 145,
        searchCount: 41,
      },
    ];

    const itemIds: number[] = [];
    for (const item of items) {
      const result = await db.insert(knowledgeItems).values(item);
      itemIds.push(Number(result[0].insertId));
    }

    // Link tags
    const mappings = [
      [0, 0], [0, 7], [0, 9],
      [1, 0], [1, 7], [1, 9], [1, 10],
      [2, 2], [2, 8], [2, 9],
      [3, 1], [3, 8], [3, 9],
      [4, 3], [4, 9],
      [5, 2], [5, 8],
      [6, 4], [6, 8],
      [7, 5], [7, 8], [7, 9],
    ];

    for (const [itemIdx, tagIdx] of mappings) {
      await db.insert(knowledgeItemTags).values({
        itemId: itemIds[itemIdx],
        tagId: tagIds[tagIdx],
      });
    }

    // Create graph entities
    const entities = [
      { name: "H-215", type: "aircraft_model" as const, properties: { manufacturer: "中航工业", maxWeight: "7500kg" }, description: "中型多用途直升机" },
      { name: "H-225", type: "aircraft_model" as const, properties: { manufacturer: "中航工业", maxWeight: "11000kg" }, description: "大型多用途直升机" },
      { name: "主减速器", type: "subsystem" as const, properties: { function: "传递和减速动力" }, description: "直升机主传动系统核心部件" },
      { name: "发动机", type: "subsystem" as const, properties: { type: "涡轴发动机" }, description: "直升机动力装置" },
      { name: "液压系统", type: "subsystem" as const, properties: { pressure: "210bar" }, description: "为飞控、起落架等提供液压动力" },
      { name: "飞控系统", type: "subsystem" as const, properties: { type: "液压助力操纵" }, description: "控制直升机姿态和轨迹" },
      { name: "电气系统", type: "subsystem" as const, properties: { voltage: "28V DC" }, description: "提供电源和配电管理" },
      { name: "燃油系统", type: "subsystem" as const, properties: { tankCapacity: "1200L" }, description: "储存和供给燃油" },
      { name: "滑油散热器", type: "part" as const, properties: { pn: "350A32-1150" }, description: "滑油冷却装置" },
      { name: "液压泵", type: "part" as const, properties: { pn: "350A27-1220" }, description: "液压系统动力源" },
      { name: "伺服作动器", type: "part" as const, properties: { type: "液压伺服" }, description: "飞控系统执行机构" },
      { name: "滑油温度高", type: "fault_symptom" as const, properties: { threshold: ">95℃" }, description: "主减速器滑油温度超过正常范围" },
      { name: "液压压力低", type: "fault_symptom" as const, properties: { threshold: "<180bar" }, description: "液压系统压力低于额定值" },
      { name: "发动机启动失败", type: "fault_symptom" as const, properties: {}, description: "发动机无法正常启动" },
      { name: "飞控响应迟缓", type: "fault_symptom" as const, properties: {}, description: "操纵输入到飞控面动作存在延迟" },
      { name: "滑油散热器堵塞", type: "fault_cause" as const, properties: { probability: "高" }, description: "散热器内部油道堵塞导致散热不良" },
      { name: "液压泵磨损", type: "fault_cause" as const, properties: { probability: "中" }, description: "液压泵内部零件磨损导致压力不足" },
      { name: "启动机扭矩不足", type: "fault_cause" as const, properties: { probability: "高" }, description: "启动机输出功率不足" },
      { name: "伺服阀受潮", type: "fault_cause" as const, properties: { probability: "中" }, description: "伺服阀内部受潮导致阀芯卡滞" },
      { name: "更换滑油散热器", type: "repair_action" as const, properties: { hours: "4-6" }, description: "拆卸并更换滑油散热器组件" },
      { name: "清洗伺服阀", type: "repair_action" as const, properties: { hours: "2-3" }, description: "用无水乙醇清洗伺服阀内部" },
      { name: "更换液压泵", type: "repair_action" as const, properties: { hours: "6-8" }, description: "拆卸并更换液压泵" },
      { name: "力矩扳手", type: "tool_material" as const, properties: { spec: "5-50N·m" }, description: "精密力矩紧固工具" },
      { name: "滑油", type: "tool_material" as const, properties: { spec: "MIL-PRF-23699" }, description: "涡轮滑油" },
      { name: "液压油", type: "tool_material" as const, properties: { spec: "MIL-PRF-5606" }, description: "航空液压油" },
    ];

    const entityIds: number[] = [];
    for (const entity of entities) {
      const result = await db.insert(knowledgeEntities).values(entity);
      entityIds.push(Number(result[0].insertId));
    }

    // Create relations
    const relations = [
      { sourceId: entityIds[11], targetId: entityIds[15], relationType: "causes" as const, confidence: 90 },
      { sourceId: entityIds[15], targetId: entityIds[19], relationType: "solves" as const, confidence: 95 },
      { sourceId: entityIds[8], targetId: entityIds[2], relationType: "belongs_to" as const, confidence: 100 },
      { sourceId: entityIds[19], targetId: entityIds[22], relationType: "depends_on" as const, confidence: 100 },
      { sourceId: entityIds[19], targetId: entityIds[23], relationType: "depends_on" as const, confidence: 100 },
      { sourceId: entityIds[12], targetId: entityIds[16], relationType: "causes" as const, confidence: 85 },
      { sourceId: entityIds[16], targetId: entityIds[21], relationType: "solves" as const, confidence: 90 },
      { sourceId: entityIds[9], targetId: entityIds[4], relationType: "belongs_to" as const, confidence: 100 },
      { sourceId: entityIds[21], targetId: entityIds[22], relationType: "depends_on" as const, confidence: 100 },
      { sourceId: entityIds[21], targetId: entityIds[24], relationType: "depends_on" as const, confidence: 100 },
      { sourceId: entityIds[13], targetId: entityIds[17], relationType: "causes" as const, confidence: 80 },
      { sourceId: entityIds[14], targetId: entityIds[18], relationType: "causes" as const, confidence: 75 },
      { sourceId: entityIds[18], targetId: entityIds[20], relationType: "solves" as const, confidence: 85 },
      { sourceId: entityIds[10], targetId: entityIds[5], relationType: "belongs_to" as const, confidence: 100 },
      { sourceId: entityIds[2], targetId: entityIds[0], relationType: "belongs_to" as const, confidence: 100 },
      { sourceId: entityIds[2], targetId: entityIds[1], relationType: "belongs_to" as const, confidence: 100 },
      { sourceId: entityIds[3], targetId: entityIds[0], relationType: "belongs_to" as const, confidence: 100 },
      { sourceId: entityIds[3], targetId: entityIds[1], relationType: "belongs_to" as const, confidence: 100 },
    ];

    for (const relation of relations) {
      await db.insert(entityRelations).values(relation);
    }

    seeded = true;
    console.log("Database seeded successfully!");
  } catch (e) {
    console.error("Seed error:", e);
  }
}
