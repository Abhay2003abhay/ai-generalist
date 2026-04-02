# DDR Report Generator — AI-Powered Inspection Analysis System

## Overview

A full-stack AI workflow that converts raw site inspection and thermal reports into structured, client-ready **Detailed Diagnostic Reports (DDR)**. Built using React + Anthropic Claude API.

---

## What It Does

Upload any combination of:
- **Inspection Report** (PDF or image) — contains site observations and issue descriptions
- **Thermal Report** (PDF or image) — contains temperature readings and thermal findings

The system uses Claude claude-sonnet-4-20250514 to:
1. Extract all textual observations and thermal findings from both documents
2. Merge and deduplicate information intelligently
3. Handle missing or conflicting data gracefully
4. Generate a fully structured DDR in JSON, rendered as a professional report

---

## Output Structure (DDR Sections)

| # | Section | Description |
|---|---------|-------------|
| 1 | Property Issue Summary | Overview of all major issues with critical issue list |
| 2 | Area-wise Observations | Per-area findings with thermal data + image placeholders |
| 3 | Probable Root Cause | Issue-by-cause mapping with confidence levels |
| 4 | Severity Assessment | Overall + per-issue severity with reasoning |
| 5 | Recommended Actions | Prioritized action items (Immediate / Short-term / Long-term) |
| 6 | Additional Notes | Extra context from documents |
| 7 | Missing / Unclear Information | Explicitly flagged gaps with "Not Available" markers |

---

## Architecture

```
User Uploads (PDF/Image)
        ↓
Base64 Encoding (in-browser)
        ↓
Anthropic API (claude-sonnet-4-20250514)
  - System Prompt: Strict DDR structure + rules
  - User Content: Document blocks + extraction instruction
        ↓
JSON Response Parsing
        ↓
React DDR Renderer
  - Severity badges, area grid, action items
  - Image placeholders with contextual labels
  - Print/PDF export support
```

---

## Key Design Decisions

### Why JSON-first output?
Claude is prompted to return strictly structured JSON (no markdown). This makes the output **deterministic and parseable**, enabling the UI to render each section independently — not just display raw text.

### Strict AI guardrails
The system prompt enforces:
- No invented facts
- Explicit "Not Available" for missing data
- Conflict flagging when documents disagree
- Client-friendly (non-technical) language

### Generalizable to any similar inspection reports
The system prompt is document-agnostic — it extracts structure from whatever content is provided. It works on residential, commercial, industrial, or any other type of inspection report.

---

## Limitations

1. **Image extraction**: The system cannot physically extract embedded images from PDFs and place them in the report. Instead, it generates accurate, context-specific **image placeholders** (e.g., "Thermal image showing heat anomaly at north wall") telling the reader what image belongs there. A production system could add a server-side PDF image extraction pipeline.

2. **Token limits**: Very large documents (100+ pages) may need chunking. Currently processes documents as-is within the 200K context window.

3. **File format support**: Currently supports PDF and image files. Word/Excel documents would need pre-conversion.

4. **No persistent storage**: Reports are session-only. A production system would add database storage and report history.

---

## How to Improve

- **Server-side image extraction**: Use `pymupdf` or `pdfimages` to extract embedded thermal images and inject them as base64 into the report
- **Multi-document chunking**: For very large documents, implement page-by-page chunking with summary merging
- **Report versioning**: Store generated reports in a database, allow re-generation and comparison
- **Export to DOCX/PDF**: Server-side rendering with `weasyprint` or `puppeteer` for pixel-perfect PDF export
- **Progress streaming**: Use Claude's streaming API for real-time section-by-section generation
- **Confidence scoring**: Add a quantitative reliability score based on completeness of input data
- **OCR fallback**: For scanned/handwritten documents, add an OCR pre-processing step

---

## Tech Stack

- **Frontend**: React (functional components, hooks)
- **AI**: Anthropic Claude claude-sonnet-4-20250514 via `/v1/messages` API
- **Document handling**: Browser FileReader API (base64 encoding)
- **Styling**: Inline CSS with design system tokens
- **Export**: Browser print API

---

## Running Locally

This is a React component (`.jsx`). To run:

```bash
# Create a new React app
npx create-react-app ddr-generator
cd ddr-generator

# Copy ddr-report-generator.jsx as src/App.jsx
cp ddr-report-generator.jsx src/App.jsx

# The Anthropic API proxy is required (no API key hardcoded)
# Deploy to claude.ai artifacts, or set up a local proxy

npm start
```

---

## Evaluation Notes

| Criterion | Approach |
|-----------|----------|
| Accuracy of extraction | Claude processes raw document content directly with zero hallucination instructions |
| Logical merging | System prompt instructs deduplication and conflict resolution |
| Missing/conflicting data | Explicit "Not Available" + conflict flagging in section 7 |
| Clarity of output | Structured JSON → visual DDR with severity badges, priorities, area grids |
| System thinking | Generalizable prompt + JSON schema that works on any inspection document type |
