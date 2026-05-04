import { GoogleGenAI } from "@google/genai";
import type { ParsedDocument } from "./parse-document";

export interface AnalysisResult {
    summary: string;
    keyPoints: string[];
    actionItems: { text: string; priority: "high" | "medium" | "low" }[];
    extractedData: {
        dates: string[];
        amounts: string[];
        names: string[];
        locations: string[];
        organizations: string[];
    };
}

const SYSTEM_PROMPT = `You are an expert document analyst AI. You will receive a document via text or as a PDF document.
Analyze the document thoroughly and return a JSON object with EXACTLY this structure (no markdown, no code fences, just raw JSON):

{
  "summary": "A 2-3 paragraph comprehensive summary of the document.",
  "keyPoints": ["Array of 3-7 key takeaways as strings"],
  "actionItems": [
    { "text": "Actionable task extracted from the document", "priority": "high|medium|low" }
  ],
  "extractedData": {
    "dates": ["Any dates or time periods mentioned"],
    "amounts": ["Any monetary amounts, percentages, or numeric figures"],
    "names": ["Names of people mentioned"],
    "locations": ["Geographic locations mentioned"],
    "organizations": ["Companies, institutions, or organizations mentioned"]
  }
}

Rules:
- The summary should be detailed and capture the essence of the document.
- Key points should be specific facts, not vague statements.
- Action items should only include genuinely actionable tasks found or implied in the document. If none exist, return an empty array.
- For extractedData, only include items actually present in the document. Use empty arrays for missing categories.
- Priority for action items: "high" = urgent/deadline-driven, "medium" = important but not urgent, "low" = nice-to-have.
- Return ONLY valid JSON. No explanation, no wrapping, no markdown.`;

function getGeminiClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === "your-api-key-here" || !apiKey.startsWith("AIza")) {
        throw new Error(
            "GEMINI_API_KEY is not configured properly. Please add your key to .env.local"
        );
    }

    return new GoogleGenAI({ apiKey });
}

function buildContentParts(doc: ParsedDocument): any[] {
    const parts: any[] = [];

    // For PDFs, send the native binary for Gemini to process
    if (doc.pdfData) {
        parts.push({
            inlineData: {
                mimeType: "application/pdf",
                data: doc.pdfData,
            },
        });
    } else {
        parts.push({ text: doc.text });
    }

    return parts;
}

function parseAIResponse(responseText: string): AnalysisResult {
    if (!responseText) throw new Error("AI returned an empty response.");

    // Strip potential markdown formatting
    let jsonString = responseText.trim();
    if (jsonString.startsWith("```")) {
        jsonString = jsonString.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    try {
        const parsed: AnalysisResult = JSON.parse(jsonString);

        return {
            summary: parsed.summary || "No summary available.",
            keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
            actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
            extractedData: {
                dates: Array.isArray(parsed.extractedData?.dates) ? parsed.extractedData.dates : [],
                amounts: Array.isArray(parsed.extractedData?.amounts) ? parsed.extractedData.amounts : [],
                names: Array.isArray(parsed.extractedData?.names) ? parsed.extractedData.names : [],
                locations: Array.isArray(parsed.extractedData?.locations) ? parsed.extractedData.locations : [],
                organizations: Array.isArray(parsed.extractedData?.organizations) ? parsed.extractedData.organizations : [],
            },
        };
    } catch (err) {
        console.error("Failed to parse AI response as JSON:", jsonString, err);
        throw new Error("AI returned malformed JSON. Please try again.");
    }
}

/**
 * Standard (non-streaming) analysis.
 */
export async function analyzeWithAI(doc: ParsedDocument): Promise<AnalysisResult> {
    const ai = getGeminiClient();
    const contentParts = buildContentParts(doc);

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
            {
                role: "user",
                parts: [
                    {
                        text: SYSTEM_PROMPT + "\n\nPlease analyze the attached document and return the structured JSON as instructed.",
                    },
                    ...contentParts,
                ],
            },
        ],
        config: {
            responseMimeType: "application/json",
        },
    });

    return parseAIResponse(response.text || "");
}

/**
 * Streaming analysis — yields partial text chunks as the AI generates them.
 * The caller should accumulate chunks and parse the final JSON.
 */
export async function analyzeWithAIStream(
    doc: ParsedDocument
): Promise<ReadableStream<Uint8Array>> {
    const ai = getGeminiClient();
    const contentParts = buildContentParts(doc);
    const encoder = new TextEncoder();

    const response = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: [
            {
                role: "user",
                parts: [
                    {
                        text: SYSTEM_PROMPT + "\n\nPlease analyze the attached document and return the structured JSON as instructed.",
                    },
                    ...contentParts,
                ],
            },
        ],
        config: {
            responseMimeType: "application/json",
        },
    });

    let fullText = "";

    return new ReadableStream({
        async start(controller) {
            try {
                for await (const chunk of response) {
                    const text = chunk.text || "";
                    fullText += text;

                    // Send progress events
                    const event = `data: ${JSON.stringify({ type: "chunk", text })}\n\n`;
                    controller.enqueue(encoder.encode(event));
                }

                // Parse the accumulated JSON and send the final structured result
                const result = parseAIResponse(fullText);
                const finalEvent = `data: ${JSON.stringify({ type: "complete", data: result })}\n\n`;
                controller.enqueue(encoder.encode(finalEvent));
                controller.close();
            } catch (error) {
                const errMsg = error instanceof Error ? error.message : "Streaming failed.";
                const errorEvent = `data: ${JSON.stringify({ type: "error", error: errMsg })}\n\n`;
                controller.enqueue(encoder.encode(errorEvent));
                controller.close();
            }
        },
    });
}
