"use client";

import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";

const LOADING_MESSAGES = [
    "Reading document...",
    "Extracting key insights...",
    "Finding action items...",
    "Categorizing data...",
    "Synthesizing summary...",
    "Almost done..."
];

export function LoadingState() {
    const [messageIndex, setMessageIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="w-full flex flex-col items-center">

            {/* Animated Status Indicator */}
            <div className="flex flex-col items-center mb-16 mt-8">
                <div className="relative w-24 h-24 flex items-center justify-center mb-8">
                    <div className="absolute inset-0 rounded-full border-4 border-dashed border-brand/30 animate-[spin_4s_linear_infinite]" />
                    <div className="absolute inset-2 rounded-full border-4 border-brand/20 border-t-brand animate-spin" />
                    <Loader2 className="w-8 h-8 text-brand animate-pulse" />
                </div>

                <motion.div
                    key={messageIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="text-2xl font-display font-medium text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400"
                >
                    {LOADING_MESSAGES[messageIndex]}
                </motion.div>
            </div>

            {/* Skeleton Dashboard Layout */}
            <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 opacity-40">
                <div className="glass-card rounded-3xl p-8 h-64 flex flex-col gap-4 relative overflow-hidden">
                    <div className="w-32 h-6 bg-slate-700/50 rounded-full animate-pulse" />
                    <div className="w-full h-4 bg-slate-700/40 rounded-full animate-pulse mt-4" />
                    <div className="w-[90%] h-4 bg-slate-700/40 rounded-full animate-pulse" />
                    <div className="w-[95%] h-4 bg-slate-700/40 rounded-full animate-pulse" />
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-[100%] animate-[shimmer_2s_infinite]" />
                </div>
                <div className="glass-card rounded-3xl p-8 h-64 flex flex-col gap-4 relative overflow-hidden">
                    <div className="w-40 h-6 bg-slate-700/50 rounded-full animate-pulse" />
                    <div className="w-full h-8 bg-slate-700/40 rounded-lg animate-pulse mt-4" />
                    <div className="w-full h-8 bg-slate-700/40 rounded-lg animate-pulse" />
                    <div className="w-[80%] h-8 bg-slate-700/40 rounded-lg animate-pulse" />
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-[100%] animate-[shimmer_2s_infinite]" />
                </div>
            </div>
        </div>
    );
}
