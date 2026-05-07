import { useState, useEffect, useRef, useCallback } from "react";
import { trpc } from "@/providers/trpc";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Info,
  Plane,
  Cog,
  Wrench,
  AlertTriangle,
  Lightbulb,
  BookOpen,
  Hammer,
  Fuel,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const entityTypeConfig: Record<string, { icon: any; color: string; label: string }> = {
  aircraft_model: { icon: Plane, color: "#059669", label: "机型" },
  subsystem: { icon: Cog, color: "#2563eb", label: "子系统" },
  part: { icon: Wrench, color: "#7c3aed", label: "部件" },
  fault_symptom: { icon: AlertTriangle, color: "#dc2626", label: "故障现象" },
  fault_cause: { icon: Lightbulb, color: "#ea580c", label: "故障原因" },
  repair_action: { icon: Hammer, color: "#0891b2", label: "维修操作" },
  tool_material: { icon: Fuel, color: "#6b7280", label: "工具材料" },
  tech_doc: { icon: BookOpen, color: "#4f46e5", label: "技术文档" },
};

function EntityIcon({ type, className = "w-4 h-4" }: { type: string; className?: string }) {
  const config = entityTypeConfig[type];
  if (!config) return <Info className={className} />;
  const Icon = config.icon;
  return <Icon className={className} style={{ color: config.color }} />;
}

const relationLabels: Record<string, string> = {
  causes: "导致",
  solves: "解决",
  belongs_to: "属于",
  references: "引用",
  depends_on: "依赖",
  similar_to: "相似",
};

interface GraphNode {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  description?: string;
}

interface GraphLink {
  source: number;
  target: number;
  relationType: string;
  confidence: number;
}

export default function GraphPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: entities } = trpc.kb.graphEntities.useQuery(
    { type: selectedType !== "all" ? selectedType : undefined, search: searchTerm || undefined }
  );
  const { data: relations } = trpc.kb.graphRelations.useQuery();

  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [links, setLinks] = useState<GraphLink[]>([]);

  // Initialize graph
  useEffect(() => {
    if (!entities || !relations) return;

    const width = 800;
    const height = 500;

    const newNodes: GraphNode[] = entities.map((e, i) => ({
      id: e.id,
      name: e.name,
      type: e.type,
      x: width / 2 + Math.cos((i / entities.length) * Math.PI * 2) * 200,
      y: height / 2 + Math.sin((i / entities.length) * Math.PI * 2) * 180,
      vx: 0,
      vy: 0,
      description: e.description || "",
    }));

    const newLinks: GraphLink[] = relations
      .filter((r) => newNodes.some((n) => n.id === r.sourceId) && newNodes.some((n) => n.id === r.targetId))
      .map((r) => ({
        source: r.sourceId,
        target: r.targetId,
        relationType: r.relationType,
        confidence: r.confidence || 100,
      }));

    setNodes(newNodes);
    setLinks(newLinks);
  }, [entities, relations]);

  // Simple force simulation
  useEffect(() => {
    if (nodes.length === 0) return;

    const interval = setInterval(() => {
      setNodes((prevNodes) => {
        const updated = prevNodes.map((n) => ({ ...n }));

        // Repulsion
        for (let i = 0; i < updated.length; i++) {
          for (let j = i + 1; j < updated.length; j++) {
            const dx = updated[j].x - updated[i].x;
            const dy = updated[j].y - updated[i].y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const force = 3000 / (dist * dist);
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            updated[i].vx -= fx;
            updated[i].vy -= fy;
            updated[j].vx += fx;
            updated[j].vy += fy;
          }
        }

        // Attraction (links)
        for (const link of links) {
          const source = updated.find((n) => n.id === link.source);
          const target = updated.find((n) => n.id === link.target);
          if (!source || !target) continue;
          const dx = target.x - source.x;
          const dy = target.y - source.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = dist * 0.001;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          source.vx += fx;
          source.vy += fy;
          target.vx -= fx;
          target.vy -= fy;
        }

        // Center force
        const cx = 400;
        const cy = 250;
        for (const node of updated) {
          node.vx += (cx - node.x) * 0.001;
          node.vy += (cy - node.y) * 0.001;
        }

        // Apply velocity and damping
        for (const node of updated) {
          node.vx *= 0.8;
          node.vy *= 0.8;
          node.x += node.vx;
          node.y += node.vy;
          node.x = Math.max(40, Math.min(760, node.x));
          node.y = Math.max(40, Math.min(460, node.y));
        }

        return updated;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [nodes.length, links]);

  const handleZoomIn = () => setZoom((z) => Math.min(z * 1.2, 3));
  const handleZoomOut = () => setZoom((z) => Math.max(z / 1.2, 0.3));
  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  }, [offset]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const getNodeColor = (type: string) => entityTypeConfig[type]?.color || "#6b7280";
  const getNodeRadius = (type: string) => {
    if (type === "aircraft_model") return 28;
    if (type === "subsystem") return 22;
    return 18;
  };

  return (
    <div className="p-6 lg:p-8 space-y-6 h-[calc(100vh-3.5rem)] lg:h-screen flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">知识图谱</h1>
          <p className="text-sm text-slate-500">可视化展示直升机维修领域知识关联</p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="搜索实体..."
            className="w-48"
          />
          <Select value={selectedType} onValueChange={setSelectedType}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder="全部类型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部类型</SelectItem>
              {Object.entries(entityTypeConfig).map(([key, config]) => (
                <SelectItem key={key} value={key}>
                  {config.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={handleZoomIn}>
            <ZoomIn className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={handleZoomOut}>
            <ZoomOut className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={handleReset}>
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* Graph */}
        <Card className="flex-1 overflow-hidden">
          <CardContent className="p-0 h-full" ref={containerRef}>
            <div
              className="w-full h-full cursor-grab active:cursor-grabbing"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              <svg
                ref={svgRef}
                viewBox="0 0 800 500"
                className="w-full h-full"
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                  transformOrigin: "center center",
                }}
              >
                {/* Links */}
                {links.map((link, i) => {
                  const source = nodes.find((n) => n.id === link.source);
                  const target = nodes.find((n) => n.id === link.target);
                  if (!source || !target) return null;
                  return (
                    <g key={i}>
                      <line
                        x1={source.x}
                        y1={source.y}
                        x2={target.x}
                        y2={target.y}
                        stroke="#94a3b8"
                        strokeWidth={1}
                        strokeOpacity={0.4}
                        strokeDasharray={link.relationType === "similar_to" ? "4,4" : "none"}
                      />
                      {/* Arrow marker */}
                      <circle
                        cx={(source.x + target.x) / 2}
                        cy={(source.y + target.y) / 2}
                        r={3}
                        fill="#94a3b8"
                        opacity={0.6}
                      />
                      <text
                        x={(source.x + target.x) / 2}
                        y={(source.y + target.y) / 2 - 8}
                        textAnchor="middle"
                        className="text-[9px] fill-slate-400"
                        style={{ textShadow: "0 0 4px white" }}
                      >
                        {relationLabels[link.relationType] || link.relationType}
                      </text>
                    </g>
                  );
                })}

                {/* Nodes */}
                {nodes.map((node) => {
                  const color = getNodeColor(node.type);
                  const radius = getNodeRadius(node.type);
                  const isSelected = selectedNode?.id === node.id;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNode(node);
                      }}
                      className="cursor-pointer transition-opacity hover:opacity-80"
                    >
                      {/* Glow effect */}
                      <circle
                        r={radius + (isSelected ? 6 : 2)}
                        fill={color}
                        opacity={isSelected ? 0.2 : 0.1}
                      />
                      {/* Outer ring */}
                      <circle
                        r={radius + (isSelected ? 2 : 0)}
                        fill="none"
                        stroke={color}
                        strokeWidth={isSelected ? 2 : 0}
                        opacity={0.5}
                      />
                      {/* Main circle */}
                      <circle
                        r={radius}
                        fill={color}
                        opacity={0.92}
                        style={{
                          filter: isSelected ? `drop-shadow(0 0 6px ${color}80)` : undefined,
                        }}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="text-[10px] fill-white font-semibold pointer-events-none"
                        style={{ textShadow: "0 1px 3px rgba(0,0,0,0.5)" }}
                      >
                        {node.name.length > 4 ? node.name.slice(0, 3) + ".." : node.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </CardContent>
        </Card>

        {/* Side Panel */}
        <div className="w-72 space-y-4 overflow-auto">
          {/* Legend */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Info className="w-4 h-4" />
                图例
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                {Object.entries(entityTypeConfig).map(([key, config]) => {
                  const Icon = config.icon;
                  return (
                    <div key={key} className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: config.color }}
                      />
                      <Icon className="w-3 h-3 text-slate-400" />
                      <span className="text-xs text-slate-600">{config.label}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Selected Node Detail */}
          {selectedNode && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <EntityIcon type={selectedNode.type} />
                  {selectedNode.name}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                <Badge
                  style={{
                    backgroundColor: entityTypeConfig[selectedNode.type]?.color + "20",
                    color: entityTypeConfig[selectedNode.type]?.color,
                    borderColor: entityTypeConfig[selectedNode.type]?.color,
                  }}
                  variant="outline"
                >
                  {entityTypeConfig[selectedNode.type]?.label || selectedNode.type}
                </Badge>
                {selectedNode.description && (
                  <p className="text-sm text-slate-500">{selectedNode.description}</p>
                )}

                {/* Related entities */}
                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-700">关联关系：</p>
                  {links
                    .filter((l) => l.source === selectedNode.id || l.target === selectedNode.id)
                    .map((link, i) => {
                      const otherId = link.source === selectedNode.id ? link.target : link.source;
                      const other = nodes.find((n) => n.id === otherId);
                      if (!other) return null;
                      return (
                        <div
                          key={i}
                          className="flex items-center gap-1 text-xs cursor-pointer hover:text-emerald-600"
                          onClick={() => setSelectedNode(other)}
                        >
                          <span className="text-slate-400">
                            {link.source === selectedNode.id ? "→" : "←"}
                          </span>
                          <span>{relationLabels[link.relationType]}</span>
                          <span className="font-medium">{other.name}</span>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stats */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">统计信息</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center p-2 rounded-lg bg-slate-50">
                  <p className="text-lg font-bold">{nodes.length}</p>
                  <p className="text-xs text-slate-500">实体</p>
                </div>
                <div className="text-center p-2 rounded-lg bg-slate-50">
                  <p className="text-lg font-bold">{links.length}</p>
                  <p className="text-xs text-slate-500">关系</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}