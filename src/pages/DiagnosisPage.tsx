import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router";
import {
  Stethoscope,
  Loader2,
  CheckCircle2,
  Clock,
  Wrench,
  Shield,
  BookOpen,
  ThumbsUp,
  ThumbsDown,
  ChevronDown,
  ChevronUp,
  History,
  Zap,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const confidenceConfig = {
  high: { color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", label: "高置信度" },
  medium: { color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200", label: "中置信度" },
  low: { color: "text-red-600", bg: "bg-red-50", border: "border-red-200", label: "低置信度" },
};

export default function DiagnosisPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const utils = trpc.useUtils();

  const [symptom, setSymptom] = useState("");
  const [heliModel, setHeliModel] = useState("");
  const [subsystem, setSubsystem] = useState("");
  const [diagnosing, setDiagnosing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [expandedResult, setExpandedResult] = useState<number | null>(null);
  const [feedbackDialog, setFeedbackDialog] = useState<{ resultId: number; rating: string } | null>(null);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);

  const createSession = trpc.diagnosis.createSession.useMutation({
    onSuccess: (data) => {
      setResult(data);
      setDiagnosing(false);
    },
    onError: () => {
      setDiagnosing(false);
    },
  });

  const submitFeedback = trpc.diagnosis.submitFeedback.useMutation({
    onSuccess: () => {
      setFeedbackDialog(null);
      setFeedbackComment("");
      utils.diagnosis.listSessions.invalidate();
    },
  });

  const { data: sessionHistory } = trpc.diagnosis.listSessions.useQuery(
    { page: 1, pageSize: 10 },
    { enabled: historyOpen && isAuthenticated }
  );

  const handleDiagnose = () => {
    if (!symptom.trim()) return;
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    setDiagnosing(true);
    setResult(null);
    createSession.mutate({
      symptom: symptom.trim(),
      heliModel: heliModel === "any" ? undefined : heliModel || undefined,
      subsystem: subsystem === "any" ? undefined : subsystem || undefined,
    });
  };

  const handleFeedback = (resultId: number, rating: "useful" | "useless" | "partially") => {
    if (rating === "useful") {
      submitFeedback.mutate({ resultId, rating });
    } else {
      setFeedbackDialog({ resultId, rating });
    }
  };

  const quickSymptoms = [
    "主减速器滑油温度高于95℃",
    "液压系统压力低于额定值",
    "发动机无法正常启动",
    "飞控系统响应迟缓",
    "电气系统短路跳闸",
    "燃油系统接头渗漏",
  ];

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">智能故障诊断</h1>
        <p className="text-slate-500">基于RAG架构，结合维修知识库生成诊断建议</p>
      </div>

      {/* Input Section */}
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">故障现象描述</label>
            <Textarea
              value={symptom}
              onChange={(e) => setSymptom(e.target.value)}
              placeholder="请详细描述故障现象，如：主减速器滑油温度持续高于95℃，伴随温度警告..."
              className="min-h-[100px] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">机型（可选）</label>
              <Select value={heliModel} onValueChange={setHeliModel}>
                <SelectTrigger>
                  <SelectValue placeholder="选择机型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">不限</SelectItem>
                  <SelectItem value="H-215">H-215</SelectItem>
                  <SelectItem value="H-225">H-225</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">子系统（可选）</label>
              <Select value={subsystem} onValueChange={setSubsystem}>
                <SelectTrigger>
                  <SelectValue placeholder="选择子系统" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">不限</SelectItem>
                  <SelectItem value="主减速器">主减速器</SelectItem>
                  <SelectItem value="发动机">发动机</SelectItem>
                  <SelectItem value="液压系统">液压系统</SelectItem>
                  <SelectItem value="飞控系统">飞控系统</SelectItem>
                  <SelectItem value="电气系统">电气系统</SelectItem>
                  <SelectItem value="燃油系统">燃油系统</SelectItem>
                  <SelectItem value="传动系统">传动系统</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                onClick={handleDiagnose}
                disabled={!symptom.trim() || diagnosing}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {diagnosing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    诊断中...
                  </>
                ) : (
                  <>
                    <Stethoscope className="w-4 h-4 mr-2" />
                    开始诊断
                  </>
                )}
              </Button>
              {isAuthenticated && (
                <Button variant="outline" onClick={() => setHistoryOpen(!historyOpen)}>
                  <History className="w-4 h-4 mr-2" />
                  历史记录
                </Button>
              )}
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-1">
              <Zap className="w-3 h-3" />
              RAG增强诊断
            </div>
          </div>

          {/* Quick Symptoms */}
          {!symptom && (
            <div className="pt-2">
              <p className="text-sm text-slate-500 mb-2">常见故障现象：</p>
              <div className="flex flex-wrap gap-2">
                {quickSymptoms.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSymptom(s)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-sm text-slate-600 hover:bg-slate-200 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* History */}
      {historyOpen && sessionHistory && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <History className="w-4 h-4" />
              诊断历史
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {sessionHistory.sessions.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">暂无诊断记录</p>
            ) : (
              <div className="space-y-2">
                {sessionHistory.sessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-slate-100 cursor-pointer"
                    onClick={() => {
                      setSymptom(session.symptom);
                      setHeliModel(session.heliModel || "");
                      setSubsystem(session.subsystem || "");
                      setHistoryOpen(false);
                    }}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{session.symptom}</p>
                      <p className="text-xs text-slate-400">
                        {session.heliModel && `${session.heliModel} `}
                        {session.subsystem && `· ${session.subsystem} `}
                        · {new Date(session.createdAt).toLocaleDateString("zh-CN")}
                      </p>
                    </div>
                    <Badge variant={session.status === "completed" ? "default" : "secondary"}>
                      {session.status === "completed" ? "已完成" : "进行中"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Diagnosis Results */}
      {result && (
        <div className="space-y-4">
          {/* Overall */}
          <Card className="border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 to-teal-50/50 shadow-glow-emerald">
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/25">
                  <CheckCircle2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">诊断完成</h3>
                  <p className="text-sm text-slate-500">
                    基于维修知识库检索，为您分析出 <span className="font-semibold text-emerald-700">{result.results.length}</span> 条可能的故障原因
                    {result.overallConfidence && (
                      <span className="ml-2">
                        整体置信度：
                        <Badge
                          variant="outline"
                          className={`font-semibold ${
                            confidenceConfig[result.overallConfidence as keyof typeof confidenceConfig]?.border
                          }`}
                        >
                          {
                            confidenceConfig[result.overallConfidence as keyof typeof confidenceConfig]
                              ?.label
                          }
                        </Badge>
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Suggestions */}
              {result.suggestions && result.suggestions.length > 0 && (
                <div className="mt-4 flex items-start gap-2">
                  <HelpCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm text-slate-600">建议追问：</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {result.suggestions.map((s: string, i: number) => (
                        <button
                          key={i}
                          onClick={() => setSymptom(s)}
                          className="text-sm text-emerald-600 hover:underline"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Results List */}
          <div className="space-y-3">
            {result.results.map((item: any, index: number) => {
              const conf = confidenceConfig[item.confidence as keyof typeof confidenceConfig] || confidenceConfig.medium;
              const isExpanded = expandedResult === item.id;

              return (
                <Card
                  key={item.id}
                  className={`border-slate-100 hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300 ${
                    isExpanded ? "ring-2 ring-emerald-200 shadow-card-hover" : "shadow-card"
                  } ${index === 0 ? "border-l-4 border-l-emerald-400" : ""}`}
                >
                  <CardContent className="p-5">
                    {/* Header */}
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-9 h-9 rounded-xl ${conf.bg} flex items-center justify-center shrink-0 font-bold text-sm ${conf.color} shadow-sm`}
                      >
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-slate-900">{item.cause}</h3>
                          <Badge variant="outline" className={conf.border}>
                            <span className={conf.color}>{conf.label}</span>
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-500 mt-1">{item.description}</p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleFeedback(item.id, "useful")}
                          disabled={submitFeedback.isPending}
                        >
                          <ThumbsUp className="w-4 h-4 text-slate-400 hover:text-emerald-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleFeedback(item.id, "useless")}
                          disabled={submitFeedback.isPending}
                        >
                          <ThumbsDown className="w-4 h-4 text-slate-400 hover:text-red-500" />
                        </Button>
                      </div>
                    </div>

                    {/* Expand Button */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedResult(isExpanded ? null : item.id)}
                      className="mt-3 w-full"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-4 h-4 mr-1" />
                          收起详情
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4 mr-1" />
                          查看处置建议
                        </>
                      )}
                    </Button>

                    {/* Expanded Content */}
                    {isExpanded && (
                      <div className="mt-4 space-y-4 border-t pt-4">
                        {/* Steps */}
                        {item.steps && (
                          <div>
                            <h4 className="text-sm font-medium flex items-center gap-2 mb-2">
                              <Wrench className="w-4 h-4 text-blue-500" />
                              排故步骤
                            </h4>
                            <ol className="space-y-2">
                              {item.steps.map((step: string, i: number) => (
                                <li key={i} className="flex items-start gap-2 text-sm">
                                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-medium shrink-0 mt-0.5">
                                    {i + 1}
                                  </span>
                                  <span className="text-slate-700">{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}

                        {/* Safety */}
                        {item.safetyNotes && (
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                            <h4 className="text-sm font-medium flex items-center gap-2 text-amber-700">
                              <Shield className="w-4 h-4" />
                              安全注意事项
                            </h4>
                            <p className="text-sm text-amber-700 mt-1">{item.safetyNotes}</p>
                          </div>
                        )}

                        {/* Tools */}
                        {item.toolsMaterials && (
                          <div>
                            <h4 className="text-sm font-medium flex items-center gap-2 mb-2">
                              <Wrench className="w-4 h-4 text-slate-500" />
                              所需工具和材料
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {item.toolsMaterials.map((tool: string, i: number) => (
                                <Badge key={i} variant="secondary">
                                  {tool}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Estimated Hours */}
                        {item.estimatedHours && (
                          <div className="flex items-center gap-2 text-sm text-slate-500">
                            <Clock className="w-4 h-4" />
                            预计工时：{item.estimatedHours}
                          </div>
                        )}

                        {/* References */}
                        {item.references && (
                          <div>
                            <h4 className="text-sm font-medium flex items-center gap-2 mb-2">
                              <BookOpen className="w-4 h-4 text-emerald-500" />
                              参考来源
                            </h4>
                            <div className="space-y-1">
                              {item.references.map((ref: any, i: number) => (
                                <p key={i} className="text-sm text-emerald-600">
                                  {ref.doc}
                                  {ref.page && ` · 第${ref.page}页`}
                                  {ref.section && ` · ${ref.section}`}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Feedback Dialog */}
      <Dialog open={!!feedbackDialog} onOpenChange={() => setFeedbackDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>诊断反馈</DialogTitle>
            <DialogDescription>帮助我们改进诊断准确性</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-slate-500">请告诉我们诊断结果不准确的原因，帮助我们持续改进。</p>
            <Textarea
              value={feedbackComment}
              onChange={(e) => setFeedbackComment(e.target.value)}
              placeholder="实际故障原因是什么？系统哪里可以改进？"
              className="min-h-[100px]"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setFeedbackDialog(null)}>
                取消
              </Button>
              <Button
                onClick={() => {
                  if (feedbackDialog) {
                    submitFeedback.mutate({
                      resultId: feedbackDialog.resultId,
                      rating: feedbackDialog.rating as any,
                      comment: feedbackComment,
                    });
                  }
                }}
                disabled={submitFeedback.isPending}
              >
                提交反馈
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
