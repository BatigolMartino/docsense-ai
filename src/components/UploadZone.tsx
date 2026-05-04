"use client";

import { useState, useRef } from "react";
import { UploadCloud, File, FileText, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface UploadZoneProps {
    onAnalyze: (file: File) => void;
}

export function UploadZone({ onAnalyze }: UploadZoneProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragEnter = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const validateFile = (selectedFile: File) => {
        setError(null);
        const validTypes = ["application/pdf", "text/plain", "text/markdown", "text/csv", "text/rtf", "application/rtf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
        const validExts = [".pdf", ".txt", ".docx", ".md", ".csv", ".rtf"];

        const isValid = validTypes.includes(selectedFile.type) || validExts.some(ext => selectedFile.name.toLowerCase().endsWith(ext));

        if (!isValid) {
            setError("Please upload a PDF, TXT, DOCX, MD, CSV, or RTF file.");
            return false;
        }
        if (selectedFile.size > 25 * 1024 * 1024) {
            setError("File size must be under 25MB.");
            return false;
        }
        return true;
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files?.[0];
        if (droppedFile && validateFile(droppedFile)) {
            setFile(droppedFile);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile && validateFile(selectedFile)) {
            setFile(selectedFile);
        }
    };

    const openFileDialog = () => {
        fileInputRef.current?.click();
    };

    const getFileIcon = (fileType: string) => {
        if (fileType === "application/pdf") return <File className="w-8 h-8 text-red-400" />;
        if (fileType.includes("wordprocessingml")) return <FileText className="w-8 h-8 text-blue-400" />;
        return <FileText className="w-8 h-8 text-slate-400" />;
    };

    return (
        <div className="w-full flex flex-col items-center">
            <div
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={openFileDialog}
                className={cn(
                    "w-full h-80 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center p-8 transition-all duration-300 cursor-pointer glass-card relative overflow-hidden group",
                    isDragging ? "border-brand bg-brand/5 scale-[1.02]" : "border-slate-700/50 hover:border-brand/50 hover:bg-slate-800/20"
                )}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".pdf,.txt,.docx,.md,.csv,.rtf"
                    className="hidden"
                />

                {/* Abstract animated gradient bg for hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-brand/0 to-brand/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                {!file ? (
                    <>
                        <div className="w-20 h-20 rounded-full bg-slate-800/50 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-brand/10 transition-all duration-500">
                            <UploadCloud className={cn("w-10 h-10 transition-colors", isDragging ? "text-brand" : "text-slate-400 group-hover:text-brand")} />
                        </div>
                        <h3 className="text-2xl font-display font-semibold mb-2">Drag &amp; Drop your document here</h3>
                        <p className="text-slate-400 mb-6 text-center">
                            Supports PDF, DOCX, TXT, MD, CSV, and RTF up to 25MB
                        </p>
                        <div className="px-6 py-2 rounded-full border border-slate-700 bg-slate-800/50 text-sm font-medium text-slate-300 group-hover:border-brand/40 group-hover:text-white transition-colors">
                            Browse Files
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center animate-in fade-in zoom-in duration-300">
                        <div className="w-20 h-20 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center mb-6 relative">
                            {getFileIcon(file.type)}
                            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            </div>
                        </div>
                        <h3 className="text-xl font-medium mb-1 truncate max-w-[300px] text-white" title={file.name}>
                            {file.name}
                        </h3>
                        <p className="text-sm text-slate-400 mb-6 font-mono">
                            {(file.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                        <div className="px-4 py-1.5 rounded-full bg-slate-800 text-sm text-slate-300">
                            Click to choose a different file
                        </div>
                    </div>
                )}
            </div>

            {error && (
                <div className="mt-6 flex items-center gap-2 text-red-400 bg-red-400/10 px-4 py-3 rounded-xl border border-red-400/20 w-full animate-in slide-in-from-top-2">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <p className="text-sm font-medium">{error}</p>
                </div>
            )}

            <div className="mt-8">
                <button
                    onClick={() => file && onAnalyze(file)}
                    disabled={!file}
                    className={cn(
                        "relative overflow-hidden group px-8 py-4 rounded-full font-semibold text-lg transition-all duration-300 flex items-center gap-3",
                        file
                            ? "bg-white text-slate-900 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] hover:scale-105 active:scale-95"
                            : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                    )}
                >
                    {file && (
                        <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-brand/20 to-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                    <Sparkles className={cn("w-5 h-5", file ? "text-brand" : "text-slate-500")} />
                    <span>Analyze Document</span>
                </button>
            </div>
        </div>
    );
}
