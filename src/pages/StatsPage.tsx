import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router";
import {
  BarChart3,
  TrendingUp,
  Search,
  Stethoscope,
  Users,
  ThumbsUp,
  AlertTriangle,
  Activity,
  BookOpen,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const typeLabels: Record<string, string> = {
  manual: "维修手册",
  case: "故障案例",
  bulletin: "技术通报",
  sop: "标准作业程序",
  experience: "专家经验",
};

export default function StatsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  const { data: dashboard, isLoading } = trpc.stats.dashboard.useQuery(undefined, {
    enabled: isAdmin,
  });

  if (!isAdmin) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500">您没有权限访问此页面</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/")}>
          返回首页
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const knowledgeTypeData = dashboard?.knowledgeByType.map((k) => ({
    name: typeLabels[k.type] || k.type,
    count: k.count,
  })) || [];

  const feedbackData = [
    { name: "有用", value: Number(dashboard?.feedback.useful || 0), color: "#059669" },
    { name: "无用", value: Number(dashboard?.feedback.useless || 0), color: "#ef4444" },
    { name: "部分有用", value: Number(dashboard?.feedback.partially || 0), color: "#f59e0b" },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">系统统计</h1>
        <p className="text-sm text-slate-500">知识库运营数据和系统指标</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {knowledgeTypeData.reduce((s, d) => s + d.count, 0)}
                </p>
                <p className="text-xs text-slate-500">知识条目</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                <Stethoscope className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{Number(dashboard?.diagnosis.total || 0)}</p>
                <p className="text-xs text-slate-500">诊断次数</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
                <Search className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{Number(dashboard?.search.total || 0)}</p>
                <p className="text-xs text-slate-500">搜索次数</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center">
                <Users className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{Number(dashboard?.users.total || 0)}</p>
                <p className="text-xs text-slate-500">用户</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Knowledge Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-500" />
              知识库类型分布
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={knowledgeTypeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Feedback Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ThumbsUp className="w-4 h-4 text-emerald-500" />
              诊断反馈分布
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={feedbackData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  dataKey="value"
                  nameKey="name"
                >
                  {feedbackData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Hot Keywords & Knowledge Gaps */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              热门搜索词
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard?.hotKeywords && dashboard.hotKeywords.length > 0 ? (
              <div className="space-y-2">
                {dashboard.hotKeywords.map((kw, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-50">
                    <div className="flex items-center gap-2">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                        i < 3 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-500"
                      }`}>
                        {i + 1}
                      </span>
                      <span className="text-sm">{kw.query}</span>
                    </div>
                    <Badge variant="secondary">{kw.count}次</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">暂无数据</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              知识缺口
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard?.knowledgeGaps && dashboard.knowledgeGaps.length > 0 ? (
              <div className="space-y-2">
                {dashboard.knowledgeGaps.map((gap, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-red-50">
                    <span className="text-sm text-red-700">{gap.query}</span>
                    <Badge variant="secondary" className="bg-red-100 text-red-600">
                      {gap.searchCount}次搜索无结果
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">暂无知识缺口</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-500" />
            最近活动
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dashboard?.recentActivity && dashboard.recentActivity.length > 0 ? (
            <div className="space-y-2">
              {dashboard.recentActivity.map((act, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                      <Stethoscope className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium truncate max-w-[400px]">{act.description}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(act.createdAt).toLocaleString("zh-CN")}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline">诊断</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 text-center py-4">暂无活动</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
