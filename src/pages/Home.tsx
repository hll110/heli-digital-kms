import { Link } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/providers/trpc";
import {
  Search,
  Stethoscope,
  Database,
  Network,
  Shield,
  TrendingUp,
  FileText,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const { data: filterOptions } = trpc.kb.filterOptions.useQuery();

  const stats = [
    {
      label: "知识条目",
      value: filterOptions?.types.reduce((sum, t) => sum + t.count, 0) || 0,
      icon: FileText,
      color: "text-blue-500",
      bg: "bg-blue-50",
    },
    {
      label: "机型覆盖",
      value: filterOptions?.models.length || 2,
      icon: Shield,
      color: "text-emerald-500",
      bg: "bg-emerald-50",
    },
    {
      label: "子系统",
      value: filterOptions?.subsystems.length || 7,
      icon: Database,
      color: "text-amber-500",
      bg: "bg-amber-50",
    },
    {
      label: "故障模式",
      value: 8,
      icon: AlertTriangle,
      color: "text-red-500",
      bg: "bg-red-50",
    },
  ];

  const features = [
    {
      title: "智能检索",
      description: "基于语义相似度的自然语言知识检索，快速定位维修手册、故障案例和技术通报",
      icon: Search,
      path: "/search",
      color: "bg-blue-500",
    },
    {
      title: "智能诊断",
      description: "基于RAG架构的故障诊断，结合维修知识和故障现象，生成诊断建议和处置方案",
      icon: Stethoscope,
      path: "/diagnosis",
      color: "bg-emerald-500",
    },
    {
      title: "知识图谱",
      description: "可视化展示机型、子系统、部件、故障之间的关联关系，支持关系推理",
      icon: Network,
      path: "/graph",
      color: "bg-purple-500",
    },
    {
      title: "知识管理",
      description: "知识条目的增删改查、版本管理、审核流程，确保知识库的准确性和时效性",
      icon: Database,
      path: "/knowledge",
      color: "bg-amber-500",
      admin: true,
    },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Hero */}
      <div className="text-center space-y-4 py-8">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 text-emerald-700 text-sm font-medium">
          <Shield className="w-4 h-4" />
          <span>直升机维修保障智能化平台</span>
        </div>
        <h1 className="text-3xl lg:text-4xl font-bold text-slate-900">
          直升机数字化知识库系统
        </h1>
        <p className="text-lg text-slate-500 max-w-2xl mx-auto">
          汇聚维修手册、故障案例、技术通报等多源知识，通过知识图谱和语义索引进行结构化组织，
          结合大语言模型实现智能检索和故障诊断
        </p>
        <div className="flex items-center justify-center gap-4 pt-2">
          <Link to="/search">
            <Button size="lg" className="bg-emerald-600 hover:bg-emerald-700">
              <Search className="w-4 h-4 mr-2" />
              开始检索
            </Button>
          </Link>
          <Link to="/diagnosis">
            <Button size="lg" variant="outline">
              <Stethoscope className="w-4 h-4 mr-2" />
              智能诊断
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-slate-500">{stat.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Features */}
      <div className="grid md:grid-cols-2 gap-6">
        {features.map((feature) => {
          if (feature.admin && !isAdmin) return null;
          return (
            <Link key={feature.path} to={feature.path}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl ${feature.color} flex items-center justify-center shrink-0`}>
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold">{feature.title}</h3>
                        {feature.admin && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-xs text-slate-500">
                            管理
                          </span>
                        )}
                      </div>
                      <p className="text-slate-500 mt-1 text-sm">{feature.description}</p>
                      <div className="flex items-center gap-1 text-emerald-600 text-sm font-medium mt-3">
                        <span>立即使用</span>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Knowledge Types */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-500" />
            知识库分布
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 pt-0">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {filterOptions?.types.map((type) => (
              <div
                key={type.value}
                className="text-center p-4 rounded-lg bg-slate-50"
              >
                <p className="text-2xl font-bold text-slate-900">{type.count}</p>
                <p className="text-sm text-slate-500 mt-1">{type.label}</p>
              </div>
            )) || (
              <>
                <div className="text-center p-4 rounded-lg bg-slate-50">
                  <p className="text-2xl font-bold">2</p>
                  <p className="text-sm text-slate-500">维修手册</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-slate-50">
                  <p className="text-2xl font-bold">2</p>
                  <p className="text-sm text-slate-500">故障案例</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-slate-50">
                  <p className="text-2xl font-bold">2</p>
                  <p className="text-sm text-slate-500">技术通报</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-slate-50">
                  <p className="text-2xl font-bold">1</p>
                  <p className="text-sm text-slate-500">标准作业程序</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-slate-50">
                  <p className="text-2xl font-bold">1</p>
                  <p className="text-sm text-slate-500">专家经验</p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* System Info */}
      <div className="text-center py-6 border-t border-slate-200">
        <p className="text-sm text-slate-400">
          直升机数字化知识库系统 V1.0 | 基于RAG架构的智能维修知识管理平台
        </p>
        <p className="text-xs text-slate-400 mt-1">
          支持国产技术生态 | 私有化部署 | 数据安全可控
        </p>
      </div>
    </div>
  );
}
