import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import NotFound from "./pages/NotFound";
import LoadingScreen from "./components/LoadingScreen";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const queryClient = new QueryClient();

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady]);
  return null;
}

const App = () => {
  const [ready, setReady] = useState(false);
  const [played, setPlayed] = useState(false);
  const finish = useCallback(() => setPlayed(true), []);
  const markReady = useCallback(() => setReady(true), []);
  const isLoading = !ready || !played;

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AnimatePresence>{isLoading && <LoadingScreen onLoadingComplete={finish} />}</AnimatePresence>
        <div ref={el => { if (el) el.inert = isLoading; }} aria-hidden={isLoading}>
          <Suspense fallback={<div className="h-dvh bg-black" />}>
            <Ready onReady={markReady} />
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </Suspense>
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
