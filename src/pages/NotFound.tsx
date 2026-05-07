import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="text-center space-y-6">
        <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto">
          <FileQuestion className="w-10 h-10 text-slate-400" />
        </div>
        <div>
          <h1 className="text-4xl font-bold text-slate-900">404</h1>
          <p className="text-lg text-slate-500 mt-2">页面未找到</p>
          <p className="text-sm text-slate-400 mt-1">
            您访问的页面不存在或已被移除
          </p>
        </div>
        <Link to="/">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            返回首页
          </Button>
        </Link>
      </div>
    </div>
  );
}
