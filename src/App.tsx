import { Routes, Route } from "react-router";
import AppLayout from "@/components/layout/AppLayout";
import Home from "./pages/Home";
import SearchPage from "./pages/SearchPage";
import DiagnosisPage from "./pages/DiagnosisPage";
import KnowledgeMgmtPage from "./pages/KnowledgeMgmtPage";
import GraphPage from "./pages/GraphPage";
import StatsPage from "./pages/StatsPage";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/diagnosis" element={<DiagnosisPage />} />
        <Route path="/knowledge" element={<KnowledgeMgmtPage />} />
        <Route path="/graph" element={<GraphPage />} />
        <Route path="/stats" element={<StatsPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppLayout>
  );
}
