import { NextResponse } from "next/server";
import { parseDocument } from "@/lib/parse-document";
import { analyzeWithAI, analyzeWithAIStream } from "@/lib/analyze-with-ai";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";

export async function POST(request: Request) {
    try {
        // --- Rate Limiting ---
        const clientId = getClientIdentifier(request);
        const rateCheck = checkRateLimit(clientId, { maxRequests: 10, windowMs: 60_000 });

        if (!rateCheck.allowed) {
            return NextResponse.json(
                {
                    error: `Too many requests. Please try again in ${rateCheck.retryAfterSeconds} seconds.`,
                    code: "RATE_LIMITED",
                },
                {
                    status: 429,
                    headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
                }
            );
        }

        // --- Parse FormData ---
        const formData = await request.formData();
        const file = formData.get("file") as File;
        const streamRequested = formData.get("stream") === "true";

        if (!file) {
            return NextResponse.json(
                { error: "No file provided. Please upload a document.", code: "NO_FILE" },
                { status: 400 }
            );
        }

        if (file.size > 25 * 1024 * 1024) {
            return NextResponse.json(
                { error: "File exceeds 25MB limit.", code: "FILE_TOO_LARGE" },
                { status: 400 }
            );
        }

        // --- Parse Document ---
        let parsedDoc;
        try {
            parsedDoc = await parseDocument(file);
        } catch (parseError) {
            const message =
                parseError instanceof Error ? parseError.message : "Failed to read document.";
            return NextResponse.json(
                { error: message, code: "PARSE_ERROR" },
                { status: 422 }
            );
        }

        // --- Streaming Mode ---
        if (streamRequested) {
            try {
                const stream = await analyzeWithAIStream(parsedDoc);
                return new Response(stream, {
                    headers: {
                        "Content-Type": "text/event-stream",
                        "Cache-Control": "no-cache",
                        Connection: "keep-alive",
                    },
                });
            } catch (aiError) {
                const message =
                    aiError instanceof Error ? aiError.message : "AI analysis failed.";
                console.error("AI streaming error:", aiError);
                return NextResponse.json(
                    { error: message, code: "AI_ERROR" },
                    { status: 502 }
                );
            }
        }

        // --- Standard Mode ---
        let results;
        try {
            results = await analyzeWithAI(parsedDoc);
        } catch (aiError) {
            const message =
                aiError instanceof Error ? aiError.message : "AI analysis failed.";
            console.error("AI analysis error:", aiError);

            // Detect quota errors
            const isQuotaError =
                message.toLowerCase().includes("quota") ||
                message.toLowerCase().includes("rate limit") ||
                message.toLowerCase().includes("429");

            return NextResponse.json(
                {
                    error: isQuotaError
                        ? "AI API quota exceeded. Please wait a moment and try again."
                        : message,
                    code: isQuotaError ? "QUOTA_EXCEEDED" : "AI_ERROR",
                },
                { status: 502 }
            );
        }

        // Build fullText for document chat context.
        // For PDFs, we don't have extracted text, so we use the AI-generated summary + key points.
        let fullText = parsedDoc.text;
        if (parsedDoc.fileType === "pdf" || fullText.startsWith("[PDF Document:")) {
            fullText = [
                `Document: ${parsedDoc.fileName}`,
                "",
                "Summary:",
                results.summary,
                "",
                "Key Points:",
                ...results.keyPoints.map((p) => `- ${p}`),
                "",
                "Action Items:",
                ...results.actionItems.map((a) => `- [${a.priority}] ${a.text}`),
            ].join("\n");
        }

        return NextResponse.json(
            { ...results, fullText },
            {
                status: 200,
                headers: {
                    "X-RateLimit-Remaining": String(rateCheck.remaining),
                },
            }
        );
    } catch (error) {
        console.error("Unhandled API error:", error);
        return NextResponse.json(
            { error: "An unexpected server error occurred.", code: "INTERNAL_ERROR" },
            { status: 500 }
        );
    }
}
