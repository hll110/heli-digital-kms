import { getDb } from "../api/queries/connection";
import {
  knowledgeItems,
  knowledgeTags,
  knowledgeItemTags,
  knowledgeEntities,
  entityRelations,
  users,
} from "./schema";

async function seed() {
  const db = getDb();
  console.log("Seeding database...");

  // 检查是否已有数据
  const existingItems = await db.select().from(knowledgeItems).limit(1);
  if (existingItems.length > 0) {
    console.log("Database already seeded, skipping...");
    return;
  }

  // 创建标签
  const tagData = [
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
  for (const tag of tagData) {
    const result = await db.insert(knowledgeTags).values(tag);
    tagIds.push(Number(result[0].insertId));
  }

  // 创建知识条目
  const knowledgeData = [
    {
      title: "H-225主减速器滑油系统维护手册",
      content: `主减速器滑油系统用于润滑和冷却主减速器内部齿轮及轴承。系统包括滑油箱、滑油泵、滑油滤、滑油散热器、滑油喷嘴及相关管路。

正常工作参数：
- 滑油温度：70℃ - 95℃
- 滑油压力：2.5 - 4.5 bar
- 滑油容量：约45升

日常维护要求：
1. 每次飞行后检查滑油液面，确保在绿色刻度范围内
2. 每50飞行小时检查滑油滤压差指示器
3. 每100飞行小时取样进行理化性能检测
4. 每200飞行小时更换滑油滤
5. 每500飞行小时或6个月（先到为准）更换滑油

常见故障及处理：
- 滑油温度过高：检查散热器、滑油量、传感器
- 滑油压力低：检查泵、滤、管路泄漏
- 滑油消耗异常：检查各密封处有无渗漏`,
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
      content: `故障现象：
某架H-225直升机在执行任务过程中，飞行员报告主减速器滑油温度持续高于95℃，最高达到102℃，伴随滑油温度高警告。

排故过程：
1. 地面检查：确认滑油液面正常，无泄漏痕迹
2. 散热器检查：拆检滑油散热器，发现散热器内部油道有大量油泥沉积，散热片部分变形
3. 油滤检查：滑油滤压差指示器已弹出，滤芯严重污染
4. 滑油检测：取样检测发现滑油氧化变质，酸值超标
5. 传感器校验：温度传感器校验合格，排除误报

故障原因：
滑油长期未更换导致氧化变质，产生油泥堵塞散热器油道，散热效率下降。

处理措施：
1. 彻底清洗散热器，更换散热器芯子
2. 更换滑油和滑油滤
3. 冲洗滑油系统管路
4. 更换温度传感器密封圈
5. 试运转验证：温度恢复至82℃正常范围

经验教训：
该直升机实际飞行小时未达到换油周期，但日历时间已超过6个月，应按日历时间执行换油。`,
      summary: "H-225主减速器滑油温度高的实际排故案例，包括故障现象、排故过程和处理措施",
      type: "case" as const,
      source: "维修现场记录",
      sourceDoc: "CASE-2024-008",
      heliModel: "H-225",
      subsystem: "主减速器",
      version: "V1.0",
      status: "approved" as const,
      viewCount: 89,
      searchCount: 67,
    },
    {
      title: "液压系统压力异常技术通报",
      content: `通报编号：TB-2024-012
发布日期：2024年3月15日
适用机型：H-215、H-225
适用子系统：液压系统

问题描述：
近期部分H-215/H-225直升机出现液压系统压力波动现象，表现为液压压力在2.0-3.5bar之间波动，影响飞控系统正常工作。

根本原因：
经厂家分析，液压泵调压器内部弹簧疲劳，导致调压不稳定。该问题多发于飞行小时超过1500小时的直升机。

建议措施：
1. 对飞行小时超过1500小时的直升机，在下次定检时检查液压泵调压器性能
2. 测量液压泵输出压力稳定性，波动范围应小于±0.2bar
3. 如发现压力波动超标，更换液压泵调压器组件
4. 更换后执行液压系统完整功能测试

所需件号：
- 调压器组件：P/N 350A27-1220-01
- 密封套件：P/N 350A27-1220-SK

预计工时：4小时

厂家联系人：技术支持部 400-XXX-XXXX

注意：本通报替代TB-2023-008，原通报作废。`,
      summary: "关于H-215/H-225液压系统压力波动问题的技术通报，包含根本原因和建议措施",
      type: "bulletin" as const,
      source: "厂家技术通报",
      sourceDoc: "TB-2024-012",
      heliModel: "H-215,H-225",
      subsystem: "液压系统",
      version: "V1.0",
      status: "approved" as const,
      viewCount: 134,
      searchCount: 35,
    },
    {
      title: "发动机启动故障排故标准作业程序",
      content: `SOP编号：SOP-ENG-003
版本：V1.2
生效日期：2024年1月1日

适用范围：
H-215/H-225直升机发动机启动故障排故

排故流程：

第一步：信息收集
- 记录故障发生的具体现象（无法启动/启动中断/启动超时）
- 记录环境温度、海拔高度
- 检查电瓶电压（≥24V）
- 检查燃油液面

第二步：初步检查
- 检查启动开关和继电器状态
- 检查启动机齿轮啮合情况
- 检查点火系统火花塞状态
- 检查燃油系统供油情况

第三步：分系统隔离检查
A. 电气系统检查
- 测量启动机电源电压和电流
- 检查启动机碳刷磨损情况
- 检查点火线圈输出

B. 燃油系统检查
- 检查燃油滤压差
- 检查燃油泵输出压力
- 检查燃油喷嘴雾化情况
- 排除燃油系统空气

C. 机械系统检查
- 检查发动机转动阻力
- 检查压气机叶片状态
- 检查涡轮间隙

第四步：故障定位与修复
根据检查结果确定故障原因，执行修复：
- 电气故障：更换启动机、点火线圈或相关线路
- 燃油故障：更换油滤、油泵或清洗喷嘴
- 机械故障：按发动机大修手册执行

第五步：验证测试
- 执行地面启动测试（至少3次连续成功启动）
- 检查启动时间（≤40秒）
- 检查启动过程参数是否正常

安全注意事项：
1. 启动测试时确保消防设备就位
2. 测试区域通风良好
3. 人员远离旋翼和尾桨危险区域
4. 启动失败后必须等待30秒才能再次尝试`,
      summary: "H-215/H-225发动机启动故障的标准排故作业程序，包含详细步骤和安全注意事项",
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
      content: `专家：张工程师（高级技师，28年经验）
整理日期：2024年2月

故障现象：
某架H-225直升机在地面试车时，飞行员反映俯仰操纵杆响应存在明显延迟，操纵输入后约0.5秒飞控面才开始动作。

经验分析：
此类故障多发生在雨季或高湿度环境后，主要原因是作动器伺服阀内部受潮，导致阀芯运动阻力增大。

检查要点：
1. 首先排除液压系统整体压力问题（检查其他液压用户是否正常）
2. 检查作动器外观有无液压渗漏
3. 测量作动器空载响应时间（标准应≤0.05秒）
4. 检查伺服阀插头密封状态
5. 如空载响应正常但负载响应慢，检查机械传动环节

我的处理经验：
对于受潮导致的响应迟缓，不一定要更换作动器。可以先尝试以下步骤：
1. 作动器断电，拆下伺服阀
2. 用无水乙醇清洗伺服阀阀芯和阀套
3. 低温烘干（40℃以下）
4. 重新装配，注意清洁度
5. 通电测试响应时间

这种方法我处理过5架次，其中4架次恢复正常，避免了昂贵的主件更换。

注意：如果清洗后仍不达标，必须更换伺服阀或整体作动器，不可勉强放行。

相关参考：
- H-225飞控系统维护手册 Chapter 4.4
- 液压伺服阀维护规程 SOP-HYD-007`,
      summary: "资深技师关于飞控伺服作动器响应迟缓故障的处理经验，包含清洗修复的实用技巧",
      type: "experience" as const,
      source: "专家经验库",
      sourceDoc: "EXP-2024-003",
      heliModel: "H-225",
      subsystem: "飞控系统",
      version: "V1.0",
      status: "approved" as const,
      viewCount: 67,
      searchCount: 23,
    },
    {
      title: "H-215液压泵维护手册",
      content: `H-215液压泵为变量斜盘式轴向柱塞泵，为整个液压系统提供压力油源。

技术参数：
- 额定压力：210 bar
- 额定流量：28 L/min
- 驱动转速：3750 rpm
- 工作介质：红油MIL-PRF-5606

维护周期：
- 日常检查：检查泵体温度、有无异常噪声
- 50飞行小时：检查进出口压力
- 200飞行小时：检查壳体回油滤
- 500飞行小时：检查斜盘角度传感器
- 1000飞行小时：大修或更换

常见故障：
1. 压力不足：检查斜盘角度、补油压力、变量机构
2. 噪声过大：检查吸油管路密封、油液含气量
3. 壳体回油温度高：检查内部磨损、回油管路堵塞
4. 变量响应慢：检查斜盘传感器、控制阀

更换注意事项：
- 必须使用专用工装拆卸
- 注意保持清洁度等级NAS 7级
- 更换后必须排气并磨合运转
- 记录初始性能参数作为基准`,
      summary: "H-215液压泵的技术参数、维护周期和常见故障处理",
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
      content: `故障现象：
H-215直升机在通电检查时，主汇流条出现间歇性短路跳闸，复位后可恢复，但飞行中再次出现。

排故过程：
1. 绝缘检测：使用兆欧表测量各线路绝缘电阻，发现发动机舱某束电缆绝缘值为0.2MΩ（标准应≥10MΩ）
2. 线路排查：逐段拆解线束，发现一根电源线与金属支架长期摩擦，绝缘层破损
3. 故障定位：破损点位于发动机振动较大的区域，振动导致间歇性短路
4. 关联检查：检查同区域其他线束，发现另有2处绝缘磨损隐患

根本原因：
线束固定卡箍松动，线束与金属支架间隙不足，发动机振动导致磨损。

处理措施：
1. 更换受损电缆段
2. 重新整理线束走向，增加与金属结构的最小间距（≥10mm）
3. 更换所有松动卡箍，增加防磨套管
4. 对相关区域全部线束进行绝缘检测
5. 纳入周期性检查项目

预防措施：
- 发动机舱线束固定状态纳入每次航后检查
- 高振动区域线束增加防磨保护措施
- 建立线束绝缘电阻趋势档案`,
      summary: "H-215电气系统间歇性短路故障的完整排故案例，包含根本原因和预防措施",
      type: "case" as const,
      source: "维修现场记录",
      sourceDoc: "CASE-2024-015",
      heliModel: "H-215",
      subsystem: "电气系统",
      version: "V1.0",
      status: "approved" as const,
      viewCount: 78,
      searchCount: 19,
    },
    {
      title: "燃油系统泄漏检查技术通报",
      content: `通报编号：TB-2024-009
发布日期：2024年2月20日
适用机型：H-215、H-225

问题描述：
近期发现部分直升机燃油系统存在渗漏隐患，主要表现为燃油管路接头处微量渗漏，飞行中因振动加剧导致燃油蒸汽积聚。

检查要求：
1. 对所有燃油管路接头进行渗漏检查（使用专用检漏液或压力衰减法）
2. 检查自封接头内部密封圈状态
3. 检查金属密封锥面有无划痕或变形
4. 检查软管外层有无鼓包、裂纹

关键部位：
- 燃油泵进出口接头
- 燃油滤壳体密封
- 燃油喷嘴连接处
- 燃油箱通气系统

处理标准：
- 任何可见渗漏必须立即修复
- 接头拧紧力矩严格按手册执行，禁止凭手感
- 更换密封件时必须使用原厂件

特别提醒：
燃油蒸汽与空气混合后易燃易爆，检查区域严禁明火，保持良好通风。发现渗漏后必须彻底清洁燃油残留并检查相邻线路绝缘。

预计工时：3-5小时（视检查范围）`,
      summary: "关于燃油系统渗漏隐患检查的技术通报，包含关键部位和处理标准",
      type: "bulletin" as const,
      source: "厂家技术通报",
      sourceDoc: "TB-2024-009",
      heliModel: "H-215,H-225",
      subsystem: "燃油系统",
      version: "V1.0",
      status: "approved" as const,
      viewCount: 145,
      searchCount: 41,
    },
  ];

  const itemIds: number[] = [];
  for (const item of knowledgeData) {
    const result = await db.insert(knowledgeItems).values(item);
    itemIds.push(Number(result[0].insertId));
  }

  // 关联标签
  const tagMappings = [
    [0, 0], [0, 7], [0, 9],  // 主减速器手册
    [1, 0], [1, 7], [1, 9], [1, 10],  // 滑油温度高案例
    [2, 2], [2, 8], [2, 9],  // 液压通报
    [3, 1], [3, 8], [3, 9],  // 发动机SOP
    [4, 3], [4, 9],  // 飞控经验
    [5, 2], [5, 8],  // H-215液压手册
    [6, 4], [6, 8],  // 电气案例
    [7, 5], [7, 8], [7, 9],  // 燃油通报
  ];

  for (const [itemIdx, tagIdx] of tagMappings) {
    await db.insert(knowledgeItemTags).values({
      itemId: itemIds[itemIdx],
      tagId: tagIds[tagIdx],
    });
  }

  // 创建知识图谱实体
  const entityData = [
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
  for (const entity of entityData) {
    const result = await db.insert(knowledgeEntities).values(entity);
    entityIds.push(Number(result[0].insertId));
  }

  // 创建实体关系
  const relationData = [
    { sourceId: entityIds[11], targetId: entityIds[15], relationType: "causes" as const, confidence: 90 }, // 滑油温度高 <- 散热器堵塞
    { sourceId: entityIds[15], targetId: entityIds[19], relationType: "solves" as const, confidence: 95 }, // 散热器堵塞 -> 更换散热器
    { sourceId: entityIds[8], targetId: entityIds[2], relationType: "belongs_to" as const, confidence: 100 }, // 滑油散热器 -> 主减速器
    { sourceId: entityIds[19], targetId: entityIds[22], relationType: "depends_on" as const, confidence: 100 }, // 更换散热器 -> 力矩扳手
    { sourceId: entityIds[19], targetId: entityIds[23], relationType: "depends_on" as const, confidence: 100 }, // 更换散热器 -> 滑油
    { sourceId: entityIds[12], targetId: entityIds[16], relationType: "causes" as const, confidence: 85 }, // 液压压力低 <- 液压泵磨损
    { sourceId: entityIds[16], targetId: entityIds[21], relationType: "solves" as const, confidence: 90 }, // 液压泵磨损 -> 更换液压泵
    { sourceId: entityIds[9], targetId: entityIds[4], relationType: "belongs_to" as const, confidence: 100 }, // 液压泵 -> 液压系统
    { sourceId: entityIds[21], targetId: entityIds[22], relationType: "depends_on" as const, confidence: 100 }, // 更换液压泵 -> 力矩扳手
    { sourceId: entityIds[21], targetId: entityIds[24], relationType: "depends_on" as const, confidence: 100 }, // 更换液压泵 -> 液压油
    { sourceId: entityIds[13], targetId: entityIds[17], relationType: "causes" as const, confidence: 80 }, // 启动失败 <- 启动机扭矩不足
    { sourceId: entityIds[14], targetId: entityIds[18], relationType: "causes" as const, confidence: 75 }, // 飞控迟缓 <- 伺服阀受潮
    { sourceId: entityIds[18], targetId: entityIds[20], relationType: "solves" as const, confidence: 85 }, // 伺服阀受潮 -> 清洗伺服阀
    { sourceId: entityIds[10], targetId: entityIds[5], relationType: "belongs_to" as const, confidence: 100 }, // 伺服作动器 -> 飞控系统
    { sourceId: entityIds[2], targetId: entityIds[0], relationType: "belongs_to" as const, confidence: 100 }, // 主减速器 -> H-215
    { sourceId: entityIds[2], targetId: entityIds[1], relationType: "belongs_to" as const, confidence: 100 }, // 主减速器 -> H-225
    { sourceId: entityIds[3], targetId: entityIds[0], relationType: "belongs_to" as const, confidence: 100 }, // 发动机 -> H-215
    { sourceId: entityIds[3], targetId: entityIds[1], relationType: "belongs_to" as const, confidence: 100 }, // 发动机 -> H-225
  ];

  for (const relation of relationData) {
    await db.insert(entityRelations).values(relation);
  }

  console.log("Database seeded successfully!");
}

seed().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});
