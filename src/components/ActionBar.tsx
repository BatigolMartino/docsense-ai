"use client";

import { useState } from "react";
import { Copy, Check, RotateCcw, Download } from "lucide-react";
import type { ResultsData } from "./ResultsDashboard";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface ActionBarProps {
    data: ResultsData;
    onReset: () => void;
}

export function ActionBar({ data, onReset }: ActionBarProps) {
    const [copiedSummary, setCopiedSummary] = useState(false);
    const [copiedAll, setCopiedAll] = useState(false);

    const handleCopySummary = async () => {
        await navigator.clipboard.writeText(data.summary);
        setCopiedSummary(true);
        setTimeout(() => setCopiedSummary(false), 2000);
    };

    const handleCopyAll = async () => {
        let markdown = `# Document Summary\n\n${data.summary}\n\n`;

        markdown += `## Key Points\n`;
        data.keyPoints.forEach(pt => markdown += `- ${pt}\n`);
        markdown += `\n`;

        markdown += `## Action Items\n`;
        data.actionItems.forEach(item => markdown += `- [ ] ${item.text} (${item.priority})\n`);
        markdown += `\n`;

        markdown += `## Extracted Data\n`;
        Object.entries(data.extractedData).forEach(([cat, items]) => {
            if (items && items.length > 0) {
                markdown += `**${cat.toUpperCase()}**: ${items.join(', ')}\n`;
            }
        });

        await navigator.clipboard.writeText(markdown);
        setCopiedAll(true);
        setTimeout(() => setCopiedAll(false), 2000);
    };

    return (
        <div className="w-full flex flex-col md:flex-row items-center justify-between gap-4 mt-8 glass-card rounded-2xl p-4">
            <div className="flex items-center gap-3">
                <button
                    onClick={handleCopySummary}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 transition-colors text-sm font-medium text-slate-300 hover:text-white"
                >
                    {copiedSummary ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    {copiedSummary ? "Copied!" : "Copy Summary"}
                </button>

                <button
                    onClick={handleCopyAll}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 transition-colors text-sm font-medium text-slate-300 hover:text-white"
                >
                    {copiedAll ? <Check className="w-4 h-4 text-emerald-400" /> : <Download className="w-4 h-4" />}
                    {copiedAll ? "Copied All!" : "Copy Full Report"}
                </button>
            </div>

            <button
                onClick={onReset}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand text-white hover:bg-brand-hover hover:shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all font-medium group"
            >
                <RotateCcw className="w-4 h-4 group-hover:-rotate-90 transition-transform duration-300" />
                Analyze Another Document
            </button>
        </div>
    );
}
