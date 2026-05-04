"use client";

import { useState, useEffect } from "react";
import { FileText, Key, ListTodo, Database, CheckCircle2, Square } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { motion } from "framer-motion";

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface ActionItem {
    text: string;
    priority: "high" | "medium" | "low";
}

interface ExtractedData {
    dates: string[];
    amounts: string[];
    names: string[];
    locations: string[];
    organizations: string[];
}

export interface ResultsData {
    summary: string;
    keyPoints: string[];
    actionItems: ActionItem[];
    extractedData: ExtractedData;
    fullText?: string;
}

interface ResultsDashboardProps {
    data: ResultsData;
}

const containerVariants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.15
        }
    }
} as const;

const cardVariants = {
    hidden: { opacity: 0, y: 30 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
} as const;

const listContainerVariants = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: { staggerChildren: 0.1 }
    }
} as const;

const listItemVariants = {
    hidden: { opacity: 0, x: -20 },
    show: { opacity: 1, x: 0 }
} as const;

function AnimatedCounter({ value }: { value: number }) {
    const [count, setCount] = useState(0);

    useEffect(() => {
        let start = 0;
        const end = value;
        if (start === end) return;
        const duration = 1500;
        const incrementTime = Math.abs(Math.floor(duration / end));
        
        const timer = setInterval(() => {
            start += 1;
            setCount(start);
            if (start === end) clearInterval(timer);
        }, incrementTime);
        
        return () => clearInterval(timer);
    }, [value]);

    return <span>{count}</span>;
}

function TypingEffect({ text }: { text: string }) {
    const [displayedText, setDisplayedText] = useState("");

    useEffect(() => {
        let i = 0;
        const timer = setInterval(() => {
            setDisplayedText(text.slice(0, i));
            i++;
            if (i > text.length) clearInterval(timer);
        }, 8); // Fast typing speed
        return () => clearInterval(timer);
    }, [text]);

    return <p className="text-slate-300 leading-relaxed">{displayedText}</p>;
}

export function ResultsDashboard({ data }: ResultsDashboardProps) {
    const summary = data?.summary || "";
    const keyPoints = data?.keyPoints || [];
    const actionItems = data?.actionItems || [];
    const extractedData = data?.extractedData || {};

    const wordCount = summary.split(/\s+/).filter((w) => w.length > 0).length;

    const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});

    const toggleItem = (index: number) => {
        setCheckedItems(prev => ({ ...prev, [index]: !prev[index] }));
    };

    const priorityColors = {
        high: "bg-red-500/10 text-red-400 border-red-500/20",
        medium: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        low: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    };

    return (
        <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="w-full grid grid-cols-1 md:grid-cols-2 gap-6"
        >

            {/* Card A: Summary */}
            <motion.div 
                variants={cardVariants}
                whileHover={{ scale: 1.01, rotateX: 2, rotateY: -1, zIndex: 10 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 } as const}
                style={{ transformStyle: "preserve-3d", perspective: 1000 }}
                className="glass-card rounded-3xl p-8 flex flex-col relative overflow-hidden group"
            >
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-brand/10 flex items-center justify-center border border-brand/20">
                            <FileText className="w-5 h-5 text-brand" />
                        </div>
                        <h3 className="text-xl font-display font-semibold">Summary</h3>
                    </div>
                    <div className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-medium text-slate-400">
                        <AnimatedCounter value={wordCount} /> words
                    </div>
                </div>
                <div className="prose prose-invert max-w-none hover:prose-a:text-brand">
                    <TypingEffect text={summary} />
                </div>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-brand via-blue-500 to-purple-500 opacity-50 group-hover:opacity-100 transition-opacity" />
            </motion.div>

            {/* Card B: Key Points */}
            <motion.div 
                variants={cardVariants}
                whileHover={{ scale: 1.01, rotateX: 2, rotateY: 1, zIndex: 10 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 } as const}
                style={{ transformStyle: "preserve-3d", perspective: 1000 }}
                className="glass-card rounded-3xl p-8 flex flex-col relative overflow-hidden group"
            >
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
                        <Key className="w-5 h-5 text-purple-400" />
                    </div>
                    <h3 className="text-xl font-display font-semibold">Key Points</h3>
                </div>
                <motion.ul variants={listContainerVariants} className="flex flex-col gap-3">
                    {keyPoints.length > 0 ? (
                        keyPoints.map((point, index) => (
                            <motion.li variants={listItemVariants} key={index} className="flex gap-3 bg-slate-800/30 p-4 rounded-2xl border border-slate-700/50 hover:bg-slate-800/50 transition-colors">
                                <CheckCircle2 className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
                                <span className="text-slate-300 leading-snug">{point}</span>
                            </motion.li>
                        ))
                    ) : (
                        <p className="text-slate-500 italic">No key points detected.</p>
                    )}
                </motion.ul>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-pink-500 opacity-50 group-hover:opacity-100 transition-opacity" />
            </motion.div>

            {/* Card C: Action Items */}
            <motion.div 
                variants={cardVariants}
                whileHover={{ scale: 1.01, rotateX: -2, rotateY: -1, zIndex: 10 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 } as const}
                style={{ transformStyle: "preserve-3d", perspective: 1000 }}
                className="glass-card rounded-3xl p-8 flex flex-col relative overflow-hidden group"
            >
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                        <ListTodo className="w-5 h-5 text-amber-400" />
                    </div>
                    <h3 className="text-xl font-display font-semibold">Action Items</h3>
                </div>
                <motion.ul variants={listContainerVariants} className="flex flex-col gap-3">
                    {actionItems.length > 0 ? (
                        actionItems.map((item, index) => {
                            const isChecked = checkedItems[index];
                            return (
                                <motion.li 
                                    variants={listItemVariants} 
                                    key={index} 
                                    onClick={() => toggleItem(index)}
                                    className={cn(
                                        "flex gap-3 items-center p-3 rounded-2xl border cursor-pointer transition-all duration-300",
                                        isChecked ? "bg-emerald-500/10 border-emerald-500/30" : "bg-slate-800/30 border-slate-700/50 hover:border-slate-600"
                                    )}
                                >
                                    <div className="flex-shrink-0">
                                        {isChecked ? (
                                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                                            </motion.div>
                                        ) : (
                                            <Square className="w-5 h-5 text-slate-500 hover:text-brand transition-colors" />
                                        )}
                                    </div>
                                    <span className={cn(
                                        "flex-1 leading-snug transition-all duration-300",
                                        isChecked ? "text-slate-500 line-through" : "text-slate-300"
                                    )}>
                                        {item?.text}
                                    </span>
                                    <span className={cn(
                                        "px-2.5 py-1 rounded-md text-xs font-semibold capitalize border transition-all duration-300",
                                        isChecked ? "opacity-50" : "",
                                        priorityColors[item?.priority] || priorityColors.medium
                                    )}>
                                        {item?.priority || "medium"}
                                    </span>
                                </motion.li>
                            );
                        })
                    ) : (
                        <p className="text-slate-500 italic">No action items detected.</p>
                    )}
                </motion.ul>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 to-orange-500 opacity-50 group-hover:opacity-100 transition-opacity" />
            </motion.div>

            {/* Card D: Extracted Data */}
            <motion.div 
                variants={cardVariants}
                whileHover={{ scale: 1.01, rotateX: -2, rotateY: 1, zIndex: 10 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 } as const}
                style={{ transformStyle: "preserve-3d", perspective: 1000 }}
                className="glass-card rounded-3xl p-8 flex flex-col relative overflow-hidden group"
            >
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                        <Database className="w-5 h-5 text-emerald-400" />
                    </div>
                    <h3 className="text-xl font-display font-semibold">Extracted Data</h3>
                </div>
                <motion.div variants={listContainerVariants} className="flex flex-col gap-5">
                    {(Object.entries(extractedData) as [string, string[]][]).map(([category, items]) => {
                        if (!items || items.length === 0) return null;
                        return (
                            <motion.div variants={listItemVariants} key={category}>
                                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                                    {category}
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                    {items.map((item, idx) => (
                                        <span
                                            key={idx}
                                            className="px-3 py-1 bg-white/5 border border-white/10 rounded-lg text-sm text-slate-300 hover:bg-brand/10 hover:text-brand hover:border-brand/30 transition-colors cursor-default"
                                        >
                                            {item}
                                        </span>
                                    ))}
                                </div>
                            </motion.div>
                        );
                    })}
                </motion.div>
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-teal-500 opacity-50 group-hover:opacity-100 transition-opacity" />
            </motion.div>

        </motion.div>
    );
}
