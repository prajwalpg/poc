import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ProctorProvider } from "@/context/ProctorContext";
import Login from "./pages/Login";
import PermissionCheck from "./pages/PermissionCheck";
import RulesPage from "./pages/RulesPage";
import TestPage from "./pages/TestPage";
import Results from "./pages/Results";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();


const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ProctorProvider>
        <Toaster />
        <Sonner position="top-right" />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/permissions" element={<PermissionCheck />} />
            <Route path="/rules" element={<RulesPage />} />
            <Route path="/test" element={<TestPage />} />
            <Route path="/results" element={<Results />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </ProctorProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
