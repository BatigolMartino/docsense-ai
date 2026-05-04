/* eslint-disable @typescript-eslint/no-require-imports */

const MAX_TEXT_LENGTH = 100_000; // Cap text sent to AI

export interface ParsedDocument {
    /** Always present: the extracted text content of the document */
    text: string;
    /** For PDFs, also includes the base64-encoded binary for native Gemini PDF processing */
    pdfData?: string;
    /** Original file name */
    fileName: string;
    /** Detected file type */
    fileType: "pdf" | "docx" | "txt" | "md" | "csv" | "rtf";
}

/**
 * Strips RTF control codes and extracts plain text.
 */
function stripRtf(rtf: string): string {
    // Remove RTF header/footer groups
    let text = rtf;

    // Remove {\fonttbl ...}, {\colortbl ...}, {\stylesheet ...} etc.
    text = text.replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|pict)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/gi, "");

    // Remove RTF control words like \par, \b, \i, etc.
    text = text.replace(/\\[a-z]+[-]?\d*\s?/gi, "");

    // Remove escaped special characters
    text = text.replace(/\\\{/g, "{").replace(/\\\}/g, "}").replace(/\\\\/g, "\\");

    // Remove remaining braces
    text = text.replace(/[{}]/g, "");

    // Clean up whitespace
    text = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

    return text;
}

/**
 * Extracts plain text from uploaded documents.
 * For PDFs, also returns the base64-encoded data for native Gemini processing.
 */
export async function parseDocument(file: File): Promise<ParsedDocument> {
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = file.name.toLowerCase();

    // Determine file type
    let fileType: ParsedDocument["fileType"];
    if (fileName.endsWith(".pdf")) fileType = "pdf";
    else if (fileName.endsWith(".docx")) fileType = "docx";
    else if (fileName.endsWith(".txt")) fileType = "txt";
    else if (fileName.endsWith(".md")) fileType = "md";
    else if (fileName.endsWith(".csv")) fileType = "csv";
    else if (fileName.endsWith(".rtf")) fileType = "rtf";
    else {
        throw new Error(
            `Unsupported file type: "${file.name}". Supported formats: PDF, DOCX, TXT, MD, CSV, RTF.`
        );
    }

    let text = "";
    let pdfData: string | undefined;

    switch (fileType) {
        case "pdf": {
            // Store base64 for native Gemini PDF processing
            pdfData = buffer.toString("base64");
            // We'll set text to a placeholder — the AI analysis will generate proper text
            // but for chat context, we need something. The analyze endpoint will
            // populate fullText from the AI summary + key points as fallback.
            text = `[PDF Document: ${file.name}]`;
            break;
        }

        case "docx": {
            const mammoth = require("mammoth") as {
                extractRawText: (opts: { buffer: Buffer }) => Promise<{ value: string }>;
            };
            const result = await mammoth.extractRawText({ buffer });
            text = result.value;
            break;
        }

        case "rtf": {
            const rawRtf = buffer.toString("utf-8");
            text = stripRtf(rawRtf);
            break;
        }

        case "csv": {
            // Read CSV as plain text — the AI will understand tabular data
            text = buffer.toString("utf-8");
            // Prepend a hint so the AI knows it's tabular data
            text = `[This is CSV/tabular data]\n${text}`;
            break;
        }

        case "txt":
        case "md":
        default: {
            text = buffer.toString("utf-8");
            break;
        }
    }

    text = text.trim();

    if ((!text || text.length === 0) && !pdfData) {
        throw new Error("The uploaded document appears to be empty or unreadable.");
    }

    if (text.length > MAX_TEXT_LENGTH) {
        text = text.slice(0, MAX_TEXT_LENGTH);
    }

    return { text, pdfData, fileName: file.name, fileType };
}
