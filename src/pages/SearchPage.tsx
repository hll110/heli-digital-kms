import { useState } from "react";
import { trpc } from "@/providers/trpc";
import {
  Search,
  Filter,
  FileText,
  BookOpen,
  AlertTriangle,
  ClipboardList,
  UserCircle,
  Eye,
  Calendar,
  Tag,
  X,
  Lightbulb,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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
import { ScrollArea } from "@/components/ui/scroll-area";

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

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedModel, setSelectedModel] = useState<string>("all");
  const [selectedSubsystem, setSelectedSubsystem] = useState<string>("all");
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: filterOptions } = trpc.kb.filterOptions.useQuery();
  const { data: hotKeywords } = trpc.kb.hotKeywords.useQuery();

  const { data: searchResult, isLoading } = trpc.kb.search.useQuery(
    {
      query: searchQuery,
      filters: {
        type: selectedType !== "all" ? selectedType : undefined,
        heliModel: selectedModel !== "all" ? selectedModel : undefined,
        subsystem: selectedSubsystem !== "all" ? selectedSubsystem : undefined,
      },
      page: 1,
      pageSize: 10,
    },
    { enabled: searchQuery.length > 0 }
  );

  const { data: itemDetail } = trpc.kb.getById.useQuery(
    { id: selectedItem?.id || 0 },
    { enabled: !!selectedItem }
  );

  const handleSearch = () => {
    if (query.trim()) {
      setSearchQuery(query.trim());
    }
  };

  const handleKeywordClick = (keyword: string) => {
    setQuery(keyword);
    setSearchQuery(keyword);
  };

  const openDetail = (item: any) => {
    setSelectedItem(item);
    setDialogOpen(true);
  };

  const clearFilters = () => {
    setSelectedType("all");
    setSelectedModel("all");
    setSelectedSubsystem("all");
  };

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">智能知识检索</h1>
        <p className="text-slate-500">基于语义相似度的自然语言知识检索</p>
      </div>

      {/* Search Box */}
      <div className="space-y-4">
        <div className="flex gap-2">
          <div className="flex-1 relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="输入故障现象、关键词或自然语言描述..."
              className="pl-10 h-12 text-base shadow-sm focus:shadow-md transition-all border-slate-200 focus:border-emerald-300"
            />
          </div>
          <Button
            onClick={handleSearch}
            className="h-12 px-6 bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/30 transition-all"
          >
            <Search className="w-4 h-4 mr-2" />
            检索
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="h-12 px-4 border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all"
          >
            <Filter className="w-4 h-4 mr-2" />
            筛选
          </Button>
        </div>

        {/* Filters */}
        {showFilters && (
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">高级筛选</h3>
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X className="w-4 h-4 mr-1" />
                  清除
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm text-slate-500 mb-1 block">文档类型</label>
                  <Select value={selectedType} onValueChange={setSelectedType}>
                    <SelectTrigger>
                      <SelectValue placeholder="全部类型" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部类型</SelectItem>
                      {filterOptions?.types.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label} ({t.count})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm text-slate-500 mb-1 block">机型</label>
                  <Select value={selectedModel} onValueChange={setSelectedModel}>
                    <SelectTrigger>
                      <SelectValue placeholder="全部机型" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部机型</SelectItem>
                      {filterOptions?.models.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm text-slate-500 mb-1 block">子系统</label>
                  <Select value={selectedSubsystem} onValueChange={setSelectedSubsystem}>
                    <SelectTrigger>
                      <SelectValue placeholder="全部子系统" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部子系统</SelectItem>
                      {filterOptions?.subsystems.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Hot Keywords */}
        {!searchQuery && hotKeywords && hotKeywords.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <span className="text-sm text-slate-500">热门搜索：</span>
            {hotKeywords.slice(0, 6).map((kw) => (
              <button
                key={kw.query}
                onClick={() => handleKeywordClick(kw.query)}
                className="px-3 py-1 rounded-full bg-slate-100 text-sm text-slate-600 hover:bg-slate-200 transition-colors"
              >
                {kw.query}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      {isLoading && (
        <div className="text-center py-12">
          <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full mx-auto" />
          <p className="text-slate-500 mt-4">正在检索知识库...</p>
        </div>
      )}

      {searchResult && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              找到 <span className="font-semibold text-slate-900">{searchResult.total}</span> 条相关结果
              {searchResult.suggestions.length > 0 && (
                <span className="ml-2">
                  相关推荐：
                  {searchResult.suggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => handleKeywordClick(s)}
                      className="text-emerald-600 hover:underline ml-1"
                    >
                      {s}
                    </button>
                  ))}
                </span>
              )}
            </p>
          </div>

          {searchResult.results.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">未找到相关知识</p>
                <p className="text-sm text-slate-400 mt-1">请尝试其他关键词或调整筛选条件</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {searchResult.results.map((item) => {
                const Icon = typeIcons[item.type] || FileText;
                return (
                  <Card
                    key={item.id}
                    className="hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300 cursor-pointer border-slate-100"
                    onClick={() => openDetail(item)}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-lg shrink-0 ${typeColors[item.type] || "bg-slate-100"}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-slate-900">{item.title}</h3>
                            <Badge variant="secondary" className={`text-xs ${typeColors[item.type] || ""}`}>
                              {typeLabels[item.type] || item.type}
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                            {item.summary || item.content?.slice(0, 150)}
                          </p>
                          <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                            {item.heliModel && (
                              <span className="flex items-center gap-1">
                                <Tag className="w-3 h-3" />
                                {item.heliModel}
                              </span>
                            )}
                            {item.subsystem && (
                              <span className="flex items-center gap-1">
                                <Tag className="w-3 h-3" />
                                {item.subsystem}
                              </span>
                            )}
                            {item.sourceDoc && (
                              <span className="flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                {item.sourceDoc}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {item.viewCount}次浏览
                            </span>
                            {item.createdAt && (
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {new Date(item.createdAt).toLocaleDateString("zh-CN")}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className="text-lg font-semibold text-emerald-600">
                            {item.relevanceScore || 0.5}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedItem ? (
                <>
                  <Badge className={typeColors[selectedItem.type] || ""}>
                    {typeLabels[selectedItem.type] || selectedItem.type}
                  </Badge>
                  <span>{selectedItem.title}</span>
                </>
              ) : (
                "知识详情"
              )}
            </DialogTitle>
            <DialogDescription>
              {selectedItem?.sourceDoc ? `来源：${selectedItem.sourceDoc}` : "查看知识详细信息"}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-4 pr-4">
              {itemDetail?.tags && itemDetail.tags.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {itemDetail.tags.map((tag: any) => (
                    <Badge key={tag.id} variant="outline">
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-4 text-sm text-slate-500">
                {itemDetail?.heliModel && <span>机型：{itemDetail.heliModel}</span>}
                {itemDetail?.subsystem && <span>子系统：{itemDetail.subsystem}</span>}
                {itemDetail?.sourceDoc && <span>来源：{itemDetail.sourceDoc}</span>}
              </div>
              <div className="bg-slate-50 rounded-lg p-4">
                <pre className="text-sm whitespace-pre-wrap text-slate-700 leading-relaxed">
                  {itemDetail?.content || selectedItem?.content}
                </pre>
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
