"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { UploadZone } from "@/components/UploadZone";
import { LoadingState } from "@/components/LoadingState";
import { ResultsDashboard, type ResultsData } from "@/components/ResultsDashboard";
import { ActionBar } from "@/components/ActionBar";
import { DocumentChat } from "@/components/DocumentChat";
import { FileText, Sparkles } from "lucide-react";

export type AppState = "idle" | "loading" | "success" | "error";

export default function Home() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [results, setResults] = useState<ResultsData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleAnalyze = async (selectedFile: File) => {
    setFile(selectedFile);
    setAppState("loading");
    setErrorMessage("");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to analyze document.");
      }

      setResults(data);
      setAppState("success");
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error ? error.message : "An unexpected error occurred."
      );
      setAppState("error");
    }
  };

  const handleReset = () => {
    setAppState("idle");
    setFile(null);
    setResults(null);
    setErrorMessage("");
  };

  return (
    <div className="min-h-screen flex flex-col relative z-10 w-full overflow-hidden">

      {/* Abstract Background Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[1000px] h-[500px] opacity-30 pointer-events-none z-0">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[-10%] left-[20%] w-[400px] h-[400px] rounded-full bg-brand-glow blur-[120px] mix-blend-screen" 
        />
        <motion.div 
          animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0.7, 0.5] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute top-[20%] right-[20%] w-[300px] h-[300px] rounded-full bg-blue-500/20 blur-[100px] mix-blend-screen" 
        />
      </div>

      <header className="w-full border-b border-white/5 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 group cursor-pointer" onClick={handleReset}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand to-blue-600 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.5)] group-hover:shadow-[0_0_25px_rgba(6,182,212,0.7)] transition-shadow">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-semibold text-xl tracking-wide bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              DocSense <span className="text-brand">AI</span>
            </span>
          </div>
          <nav>
            <button className="text-sm font-medium text-slate-400 hover:text-white transition-colors">
              Documentation
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center pt-20 px-6 pb-24 z-10 relative">
        <div className="max-w-7xl w-full mx-auto">

          <AnimatePresence mode="wait">
            {appState === "idle" && (
              <motion.div
                key="hero-upload"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="flex flex-col items-center"
              >
                <div className="text-center mb-12 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-brand/30 bg-brand/10 text-brand text-sm font-medium mb-6">
                    <Sparkles className="w-4 h-4" />
                    <span>Next-Gen Document Intelligence</span>
                  </div>
                  <h1 className="text-5xl md:text-6xl font-display font-bold tracking-tight mb-6 leading-tight">
                    Extract insights from <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand to-blue-500">
                      hours of reading in seconds.
                    </span>
                  </h1>
                  <p className="text-lg text-slate-400">
                    Upload your PDFs, Word docs, or Text files. Our advanced AI instantly digests the content, providing brilliant summaries, key points, and actionable next steps.
                  </p>
                </div>

                <div className="w-full max-w-3xl">
                  <UploadZone onAnalyze={handleAnalyze} />
                </div>
              </motion.div>
            )}

            {appState === "loading" && (
              <motion.div
                key="loading"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                transition={{ duration: 0.4 }}
                className="w-full"
              >
                <LoadingState />
              </motion.div>
            )}

            {appState === "success" && results && (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -30 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="w-full"
              >
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 flex flex-col gap-6">
                        <ResultsDashboard data={results} />
                        <ActionBar data={results} onReset={handleReset} />
                    </div>
                    <div className="lg:col-span-1">
                        <DocumentChat context={results.fullText || ""} />
                    </div>
                </div>
              </motion.div>
            )}

            {appState === "error" && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-2xl mx-auto flex flex-col items-center text-center p-12 rounded-3xl glass-card border-red-500/20"
              >
                <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mb-6">
                  <FileText className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-display font-semibold mb-2">Analysis Failed</h3>
                <p className="text-slate-400 mb-8">
                  {errorMessage || "We encountered an issue while processing your document. Please ensure it is a valid format and try again."}
                </p>
                <button
                  onClick={handleReset}
                  className="px-6 py-3 rounded-xl bg-white text-slate-900 font-medium hover:bg-slate-200 transition-colors"
                >
                  Try Another Document
                </button>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </main>
    </div>
  );
}
