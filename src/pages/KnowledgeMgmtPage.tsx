import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  BookOpen,
  AlertTriangle,
  ClipboardList,
  UserCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const typeIcons: Record<string, any> = {
  manual: BookOpen,
  case: FileText,
  bulletin: AlertTriangle,
  sop: ClipboardList,
  experience: UserCircle,
};

const typeColors: Record<string, string> = {
  manual: "bg-blue-100 text-blue-700",
  case: "bg-amber-100 text-amber-700",
  bulletin: "bg-red-100 text-red-700",
  sop: "bg-emerald-100 text-emerald-700",
  experience: "bg-purple-100 text-purple-700",
};

const typeLabels: Record<string, string> = {
  manual: "维修手册",
  case: "故障案例",
  bulletin: "技术通报",
  sop: "标准作业程序",
  experience: "专家经验",
};

const statusConfig: Record<string, { color: string; label: string; icon: any }> = {
  approved: { color: "bg-emerald-100 text-emerald-700", label: "已发布", icon: CheckCircle2 },
  draft: { color: "bg-slate-100 text-slate-600", label: "草稿", icon: Clock },
  pending: { color: "bg-amber-100 text-amber-700", label: "待审核", icon: Clock },
  rejected: { color: "bg-red-100 text-red-700", label: "已拒绝", icon: XCircle },
};

export default function KnowledgeMgmtPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const utils = trpc.useUtils();

  const isAdmin = user?.role === "admin";

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterType, setFilterType] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data, isLoading } = trpc.knowledgeMgmt.list.useQuery({
    page,
    pageSize: 20,
    status: filterStatus || undefined,
    type: filterType || undefined,
    search: search || undefined,
  });

  const createMutation = trpc.knowledgeMgmt.create.useMutation({
    onSuccess: () => {
      utils.knowledgeMgmt.list.invalidate();
      setDialogOpen(false);
      resetForm();
    },
  });

  const updateMutation = trpc.knowledgeMgmt.update.useMutation({
    onSuccess: () => {
      utils.knowledgeMgmt.list.invalidate();
      setDialogOpen(false);
      setEditingItem(null);
      resetForm();
    },
  });

  const deleteMutation = trpc.knowledgeMgmt.delete.useMutation({
    onSuccess: () => {
      utils.knowledgeMgmt.list.invalidate();
      setDeleteId(null);
    },
  });

  const approveMutation = trpc.knowledgeMgmt.approve.useMutation({
    onSuccess: () => utils.knowledgeMgmt.list.invalidate(),
  });

  // Form state
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formSummary, setFormSummary] = useState("");
  const [formType, setFormType] = useState<string>("manual");
  const [formSource, setFormSource] = useState("");
  const [formSourceDoc, setFormSourceDoc] = useState("");
  const [formHeliModel, setFormHeliModel] = useState("");
  const [formSubsystem, setFormSubsystem] = useState("");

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

  const resetForm = () => {
    setFormTitle("");
    setFormContent("");
    setFormSummary("");
    setFormType("manual");
    setFormSource("");
    setFormSourceDoc("");
    setFormHeliModel("");
    setFormSubsystem("");
  };

  const openCreate = () => {
    setEditingItem(null);
    resetForm();
    setDialogOpen(true);
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormContent(item.content || "");
    setFormSummary(item.summary || "");
    setFormType(item.type);
    setFormSource(item.source || "");
    setFormSourceDoc(item.sourceDoc || "");
    setFormHeliModel(item.heliModel || "");
    setFormSubsystem(item.subsystem || "");
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formTitle.trim() || !formContent.trim()) return;

    if (editingItem) {
      updateMutation.mutate({
        id: editingItem.id,
        title: formTitle,
        content: formContent,
        summary: formSummary || undefined,
        type: formType as any,
        source: formSource || undefined,
        sourceDoc: formSourceDoc || undefined,
        heliModel: formHeliModel === "any" ? undefined : formHeliModel || undefined,
        subsystem: formSubsystem === "any" ? undefined : formSubsystem || undefined,
      });
    } else {
      createMutation.mutate({
        title: formTitle,
        content: formContent,
        summary: formSummary || undefined,
        type: formType as any,
        source: formSource || undefined,
        sourceDoc: formSourceDoc || undefined,
        heliModel: formHeliModel === "any" ? undefined : formHeliModel || undefined,
        subsystem: formSubsystem === "any" ? undefined : formSubsystem || undefined,
      });
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">知识管理</h1>
          <p className="text-sm text-slate-500">管理知识库条目、版本和审核</p>
        </div>
        <Button onClick={openCreate} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-2" />
          新建知识
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索知识标题或内容..."
                  className="pl-9"
                />
              </div>
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="全部类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部类型</SelectItem>
                {Object.entries(typeLabels).map(([key, label]) => (
                  <SelectItem key={key} value={key}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="全部状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="approved">已发布</SelectItem>
                <SelectItem value="pending">待审核</SelectItem>
                <SelectItem value="draft">草稿</SelectItem>
                <SelectItem value="rejected">已拒绝</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full mx-auto" />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-slate-50">
                      <th className="text-left px-4 py-3 text-sm font-medium text-slate-500">标题</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-slate-500">类型</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-slate-500">状态</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-slate-500">机型/子系统</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-slate-500">浏览</th>
                      <th className="text-left px-4 py-3 text-sm font-medium text-slate-500">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.items.map((item) => {
                      const Icon = typeIcons[item.type] || FileText;
                      const typeColor = typeColors[item.type] || "bg-slate-100";
                      const statusConf = statusConfig[item.status] || statusConfig.draft;
                      const StatusIcon = statusConf.icon;

                      return (
                        <tr key={item.id} className="border-b hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                              <span className="font-medium text-sm truncate max-w-[250px]">{item.title}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="secondary" className={`text-xs ${typeColor}`}>
                              {typeLabels[item.type] || item.type}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`text-xs ${statusConf.color}`}>
                              <StatusIcon className="w-3 h-3 mr-1" />
                              {statusConf.label}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-500">
                            {item.heliModel && <span>{item.heliModel}</span>}
                            {item.subsystem && <span className="ml-1">· {item.subsystem}</span>}
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-500">{item.viewCount}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="sm" onClick={() => openEdit(item)}>
                                <Pencil className="w-4 h-4" />
                              </Button>
                              {item.status === "pending" && (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => approveMutation.mutate({ id: item.id, status: "approved" })}
                                  >
                                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => approveMutation.mutate({ id: item.id, status: "rejected" })}
                                  >
                                    <XCircle className="w-4 h-4 text-red-500" />
                                  </Button>
                                </>
                              )}
                              <Button variant="ghost" size="sm" onClick={() => setDeleteId(item.id)}>
                                <Trash2 className="w-4 h-4 text-red-400" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t">
                  <p className="text-sm text-slate-500">
                    共 {data.total} 条，第 {data.page}/{data.totalPages} 页
                  </p>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                      disabled={page >= data.totalPages}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? "编辑知识" : "新建知识"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "修改现有知识条目" : "添加新的维修知识到知识库"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-sm font-medium mb-1 block">标题 *</label>
              <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="知识标题" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">类型 *</label>
                <Select value={formType} onValueChange={setFormType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(typeLabels).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">来源文档</label>
                <Input value={formSourceDoc} onChange={(e) => setFormSourceDoc(e.target.value)} placeholder="文档编号" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">机型</label>
                <Select value={formHeliModel} onValueChange={setFormHeliModel}>
                  <SelectTrigger>
                    <SelectValue placeholder="选择机型" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">不限</SelectItem>
                    <SelectItem value="H-215">H-215</SelectItem>
                    <SelectItem value="H-225">H-225</SelectItem>
                    <SelectItem value="H-215,H-225">H-215/H-225</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">子系统</label>
                <Select value={formSubsystem} onValueChange={setFormSubsystem}>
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
            <div>
              <label className="text-sm font-medium mb-1 block">摘要</label>
              <Input value={formSummary} onChange={(e) => setFormSummary(e.target.value)} placeholder="简要描述知识内容" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">内容 *</label>
              <Textarea
                value={formContent}
                onChange={(e) => setFormContent(e.target.value)}
                placeholder="知识详细内容..."
                className="min-h-[200px] resize-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>取消</Button>
              <Button
                onClick={handleSubmit}
                disabled={!formTitle.trim() || !formContent.trim() || createMutation.isPending || updateMutation.isPending}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {createMutation.isPending || updateMutation.isPending ? "保存中..." : "保存"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>删除后无法恢复，是否继续？</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })}
              className="bg-red-600 hover:bg-red-700"
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
