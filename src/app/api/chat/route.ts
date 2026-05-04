import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";

const MAX_CONTEXT_LENGTH = 60_000; // Max chars of document context to send

/**
 * Intelligently truncates long document context.
 * Keeps the first portion and the last portion to preserve beginning and ending context.
 */
function truncateContext(context: string, maxLength: number): string {
    if (context.length <= maxLength) return context;

    const headLength = Math.floor(maxLength * 0.8);
    const tailLength = Math.floor(maxLength * 0.15);
    const head = context.slice(0, headLength);
    const tail = context.slice(-tailLength);

    return `${head}\n\n[... document truncated for length — ${context.length - maxLength} characters omitted ...]\n\n${tail}`;
}

/**
 * Validates that the messages array has the expected structure.
 */
function validateMessages(messages: unknown): messages is { role: string; content: string }[] {
    if (!Array.isArray(messages)) return false;
    return messages.every(
        (msg) =>
            typeof msg === "object" &&
            msg !== null &&
            typeof msg.role === "string" &&
            typeof msg.content === "string" &&
            (msg.role === "user" || msg.role === "assistant")
    );
}

export async function POST(request: Request) {
    try {
        // --- Rate Limiting (more generous for chat: 30 req/min) ---
        const clientId = getClientIdentifier(request);
        const rateCheck = checkRateLimit(clientId, { maxRequests: 30, windowMs: 60_000 });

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

        // --- Parse & Validate Body ---
        const body = await request.json();
        const { messages, context } = body;

        if (!messages || !context) {
            return NextResponse.json(
                { error: "Messages and document context are required.", code: "MISSING_FIELDS" },
                { status: 400 }
            );
        }

        if (!validateMessages(messages)) {
            return NextResponse.json(
                { error: "Invalid message format. Each message must have a 'role' and 'content'.", code: "INVALID_MESSAGES" },
                { status: 400 }
            );
        }

        // --- API Key Check ---
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return NextResponse.json(
                { error: "API key is not configured on the server.", code: "NO_API_KEY" },
                { status: 500 }
            );
        }

        // --- Truncate Context for Long Documents ---
        const truncatedContext = truncateContext(context, MAX_CONTEXT_LENGTH);

        const systemInstruction = `You are a helpful and expert AI assistant analyzing a document. 
The user will ask you questions about the following document text:
<document>
${truncatedContext}
</document>

Answer the user's questions accurately and concisely based ONLY on the provided document text. If the answer is not in the document, politely say so. Do not make up information.`;

        // --- Build Chat History ---
        const ai = new GoogleGenAI({ apiKey });

        // Format messages for the API
        const historyParts = messages.map((msg: { role: string; content: string }) => ({
            role: msg.role === "user" ? "user" : "model",
            parts: [{ text: msg.content }],
        }));

        // Get the latest user message
        const lastMessage = historyParts.pop();

        if (!lastMessage) {
            return NextResponse.json(
                { error: "No user message provided.", code: "NO_MESSAGE" },
                { status: 400 }
            );
        }

        // --- Call Gemini ---
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [
                { role: "user", parts: [{ text: systemInstruction }] },
                { role: "model", parts: [{ text: "Understood. I will answer based on the document." }] },
                ...historyParts,
                lastMessage,
            ],
        });

        const text = response.text;

        if (!text) {
            return NextResponse.json(
                { error: "AI returned an empty response. Please try again.", code: "EMPTY_RESPONSE" },
                { status: 502 }
            );
        }

        return NextResponse.json(
            { text },
            {
                status: 200,
                headers: {
                    "X-RateLimit-Remaining": String(rateCheck.remaining),
                },
            }
        );
    } catch (error) {
        console.error("Chat API error:", error);

        const message = error instanceof Error ? error.message : "Unknown error";
        const isQuotaError =
            message.toLowerCase().includes("quota") ||
            message.toLowerCase().includes("rate limit") ||
            message.toLowerCase().includes("429");

        return NextResponse.json(
            {
                error: isQuotaError
                    ? "AI API quota exceeded. Please wait a moment and try again."
                    : "An unexpected server error occurred.",
                code: isQuotaError ? "QUOTA_EXCEEDED" : "INTERNAL_ERROR",
            },
            { status: isQuotaError ? 429 : 500 }
        );
    }
}
