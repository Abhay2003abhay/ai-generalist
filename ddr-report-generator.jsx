import { useState, useRef, useCallback } from "react";

const COLORS = {
  primary: "#1a1a2e",
  accent: "#e94560",
  teal: "#0f6e56",
  amber: "#ba7517",
  surface: "#f8f7f4",
  card: "#ffffff",
  border: "rgba(0,0,0,0.1)",
  muted: "#6b6b6b",
  danger: "#a32d2d",
  success: "#3b6d11",
};

const SYSTEM_PROMPT = `You are an expert building diagnostics engineer specializing in creating Detailed Diagnostic Reports (DDR). 
You will be given raw inspection documents (textual and/or thermal data). 
Your task is to generate a professional, client-friendly DDR report in structured JSON format.

STRICT RULES:
- Do NOT invent facts not present in the documents
- If information conflicts, explicitly mention the conflict
- If information is missing, write "Not Available"
- Use simple, client-friendly language
- Avoid unnecessary technical jargon
- If an expected image is referenced but not extractable, mention "Image Not Available"

Return ONLY a valid JSON object (no markdown, no backticks, no preamble) with this exact structure:
{
  "reportTitle": "string - e.g. Detailed Diagnostic Report - [Property/Site Name]",
  "reportDate": "string - today's date or extracted date",
  "propertyAddress": "string or 'Not Available'",
  "preparedBy": "string or 'Not Available'",
  "executiveSummary": "string - 2-3 sentences summarizing overall findings",
  "sections": {
    "propertySummary": {
      "title": "Property Issue Summary",
      "content": "string - overview of all major issues found",
      "issueCount": number,
      "criticalIssues": ["array of strings - most critical issues"]
    },
    "areaObservations": [
      {
        "area": "string - area/room/zone name",
        "observations": ["array of observation strings"],
        "thermalFindings": "string - thermal data for this area or 'Not Available'",
        "imageNote": "string - describe what image would appear here, e.g. 'Thermal image showing heat anomaly at north wall' or 'Image Not Available'"
      }
    ],
    "rootCauses": [
      {
        "issue": "string - issue name",
        "probableCause": "string - explanation",
        "confidence": "High|Medium|Low"
      }
    ],
    "severityAssessment": {
      "overallSeverity": "Critical|High|Medium|Low",
      "reasoning": "string",
      "items": [
        {
          "issue": "string",
          "severity": "Critical|High|Medium|Low",
          "reasoning": "string"
        }
      ]
    },
    "recommendedActions": [
      {
        "priority": "Immediate|Short-term|Long-term",
        "action": "string",
        "area": "string",
        "estimatedUrgency": "string e.g. Within 24 hours / Within 1 month / Within 6 months"
      }
    ],
    "additionalNotes": "string - any extra relevant observations or context",
    "missingInformation": ["array of strings - explicitly list gaps, conflicts, or unclear data. Use 'Not Available' where applicable"]
  }
}`;

function SeverityBadge({ level }) {
  const colors = {
    Critical: { bg: "#fcebeb", color: "#a32d2d", border: "#f09595" },
    High: { bg: "#faeeda", color: "#854f0b", border: "#ef9f27" },
    Medium: { bg: "#e6f1fb", color: "#185fa5", border: "#85b7eb" },
    Low: { bg: "#eaf3de", color: "#3b6d11", border: "#97c459" },
    Immediate: { bg: "#fcebeb", color: "#a32d2d", border: "#f09595" },
    "Short-term": { bg: "#faeeda", color: "#854f0b", border: "#ef9f27" },
    "Long-term": { bg: "#eaf3de", color: "#3b6d11", border: "#97c459" },
  };
  const style = colors[level] || colors["Medium"];
  return (
    <span style={{
      background: style.bg, color: style.color,
      border: `1px solid ${style.border}`,
      borderRadius: 6, padding: "2px 10px", fontSize: 12, fontWeight: 500
    }}>{level}</span>
  );
}

function FileDropZone({ label, accept, file, onFile, icon }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) onFile(f);
  }, [onFile]);

  return (
    <div
      onClick={() => inputRef.current.click()}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      style={{
        border: `2px dashed ${dragging ? COLORS.accent : file ? COLORS.teal : COLORS.border}`,
        borderRadius: 12, padding: "28px 20px", textAlign: "center",
        cursor: "pointer", background: dragging ? "#fff5f7" : file ? "#e1f5ee" : COLORS.surface,
        transition: "all 0.2s"
      }}
    >
      <input ref={inputRef} type="file" accept={accept} style={{ display: "none" }}
        onChange={(e) => { if (e.target.files[0]) onFile(e.target.files[0]); }} />
      <div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontWeight: 500, color: file ? COLORS.teal : COLORS.primary, fontSize: 14 }}>
        {file ? file.name : label}
      </div>
      <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 4 }}>
        {file ? `${(file.size / 1024).toFixed(1)} KB` : "Click or drag & drop"}
      </div>
    </div>
  );
}

function ReportSection({ title, icon, children, accent }) {
  return (
    <div style={{
      background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}`,
      marginBottom: 20, overflow: "hidden"
    }}>
      <div style={{
        background: accent || COLORS.primary, color: "#fff",
        padding: "14px 20px", display: "flex", alignItems: "center", gap: 10
      }}>
        <span style={{ fontSize: 18 }}>{icon}</span>
        <span style={{ fontWeight: 500, fontSize: 15, letterSpacing: 0.3 }}>{title}</span>
      </div>
      <div style={{ padding: "20px" }}>{children}</div>
    </div>
  );
}

function DDRReport({ report }) {
  const s = report.sections;

  return (
    <div style={{ fontFamily: "Georgia, serif" }}>
      {/* Header */}
      <div style={{
        background: COLORS.primary, color: "#fff", borderRadius: 12,
        padding: "28px 28px 22px", marginBottom: 24
      }}>
        <div style={{ fontSize: 11, letterSpacing: 2, textTransform: "uppercase", opacity: 0.6, marginBottom: 8 }}>
          Detailed Diagnostic Report
        </div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, lineHeight: 1.3 }}>{report.reportTitle}</h1>
        <div style={{ display: "flex", gap: 24, marginTop: 16, flexWrap: "wrap" }}>
          {[
            ["Date", report.reportDate],
            ["Property", report.propertyAddress],
            ["Prepared By", report.preparedBy]
          ].map(([k, v]) => (
            <div key={k}>
              <div style={{ fontSize: 10, opacity: 0.6, textTransform: "uppercase", letterSpacing: 1 }}>{k}</div>
              <div style={{ fontSize: 14, opacity: 0.9, marginTop: 2 }}>{v}</div>
            </div>
          ))}
        </div>
        <div style={{
          background: "rgba(255,255,255,0.08)", borderRadius: 8, padding: "12px 16px",
          marginTop: 16, borderLeft: `3px solid ${COLORS.accent}`, fontSize: 14, lineHeight: 1.6, opacity: 0.9
        }}>
          {report.executiveSummary}
        </div>
      </div>

      {/* 1. Property Issue Summary */}
      <ReportSection title="1. Property Issue Summary" icon="🏗" accent="#1a1a2e">
        <p style={{ margin: "0 0 16px", lineHeight: 1.7, color: "#333", fontSize: 14 }}>
          {s.propertySummary.content}
        </p>
        {s.propertySummary.criticalIssues?.length > 0 && (
          <div>
            <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 10, color: COLORS.danger }}>
              Critical Issues Identified ({s.propertySummary.issueCount} total)
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {s.propertySummary.criticalIssues.map((issue, i) => (
                <div key={i} style={{
                  background: "#fcebeb", borderLeft: `3px solid ${COLORS.danger}`,
                  borderRadius: "0 6px 6px 0", padding: "8px 14px", fontSize: 13, color: "#333"
                }}>
                  {issue}
                </div>
              ))}
            </div>
          </div>
        )}
      </ReportSection>

      {/* 2. Area-wise Observations */}
      <ReportSection title="2. Area-wise Observations" icon="📍" accent="#0f6e56">
        {s.areaObservations?.map((area, i) => (
          <div key={i} style={{
            background: COLORS.surface, borderRadius: 10, padding: "16px", marginBottom: 16
          }}>
            <div style={{ fontWeight: 500, fontSize: 15, color: COLORS.primary, marginBottom: 12 }}>
              {area.area}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
                  Observations
                </div>
                {area.observations?.map((obs, j) => (
                  <div key={j} style={{
                    display: "flex", gap: 8, marginBottom: 6, alignItems: "flex-start", fontSize: 13, color: "#333"
                  }}>
                    <span style={{ color: COLORS.teal, marginTop: 2, flexShrink: 0 }}>◆</span>
                    <span style={{ lineHeight: 1.5 }}>{obs}</span>
                  </div>
                ))}
                {area.thermalFindings && area.thermalFindings !== "Not Available" && (
                  <div style={{
                    background: "#faeeda", borderRadius: 6, padding: "10px 12px", marginTop: 10,
                    fontSize: 12, borderLeft: "3px solid #ef9f27"
                  }}>
                    <strong style={{ color: COLORS.amber }}>Thermal Findings:</strong>
                    <span style={{ color: "#333", marginLeft: 6 }}>{area.thermalFindings}</span>
                  </div>
                )}
              </div>
              <div>
                <div style={{ fontSize: 12, color: COLORS.muted, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>
                  Associated Image
                </div>
                <div style={{
                  background: "#e8e8e8", borderRadius: 8, height: 120, display: "flex",
                  alignItems: "center", justifyContent: "center", flexDirection: "column",
                  border: "1px dashed #bbb", padding: 12, textAlign: "center"
                }}>
                  <span style={{ fontSize: 24, marginBottom: 6 }}>🖼</span>
                  <span style={{ fontSize: 11, color: COLORS.muted, lineHeight: 1.4 }}>
                    {area.imageNote || "Image Not Available"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </ReportSection>

      {/* 3. Probable Root Causes */}
      <ReportSection title="3. Probable Root Cause" icon="🔍" accent="#533ab7">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {s.rootCauses?.map((rc, i) => (
            <div key={i} style={{
              background: COLORS.surface, borderRadius: 8, padding: "14px 16px",
              display: "flex", gap: 16, alignItems: "flex-start"
            }}>
              <div style={{ flexShrink: 0 }}>
                <SeverityBadge level={rc.confidence === "High" ? "Low" : rc.confidence === "Medium" ? "Medium" : "High"} />
                <div style={{ fontSize: 10, color: COLORS.muted, marginTop: 4, textAlign: "center" }}>
                  confidence
                </div>
              </div>
              <div>
                <div style={{ fontWeight: 500, fontSize: 14, color: COLORS.primary, marginBottom: 4 }}>
                  {rc.issue}
                </div>
                <div style={{ fontSize: 13, color: "#555", lineHeight: 1.5 }}>{rc.probableCause}</div>
              </div>
            </div>
          ))}
        </div>
      </ReportSection>

      {/* 4. Severity Assessment */}
      <ReportSection title="4. Severity Assessment" icon="⚠" accent="#854f0b">
        <div style={{
          background: COLORS.surface, borderRadius: 8, padding: "14px 16px", marginBottom: 16,
          display: "flex", gap: 16, alignItems: "center"
        }}>
          <div>
            <div style={{ fontSize: 12, color: COLORS.muted }}>Overall Severity</div>
            <div style={{ marginTop: 6 }}>
              <SeverityBadge level={s.severityAssessment?.overallSeverity} />
            </div>
          </div>
          <div style={{ flex: 1, fontSize: 13, color: "#444", lineHeight: 1.5, borderLeft: "1px solid #ddd", paddingLeft: 16 }}>
            {s.severityAssessment?.reasoning}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {s.severityAssessment?.items?.map((item, i) => (
            <div key={i} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 14px", background: COLORS.surface, borderRadius: 8, gap: 12
            }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, fontSize: 13, color: COLORS.primary }}>{item.issue}</div>
                <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 2 }}>{item.reasoning}</div>
              </div>
              <SeverityBadge level={item.severity} />
            </div>
          ))}
        </div>
      </ReportSection>

      {/* 5. Recommended Actions */}
      <ReportSection title="5. Recommended Actions" icon="✅" accent="#0c447c">
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {s.recommendedActions?.map((action, i) => (
            <div key={i} style={{
              background: COLORS.surface, borderRadius: 8, padding: "14px 16px",
              display: "flex", gap: 14, alignItems: "flex-start"
            }}>
              <div style={{
                width: 28, height: 28, borderRadius: "50%", background: COLORS.primary,
                color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12, fontWeight: 600, flexShrink: 0
              }}>{i + 1}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
                  <SeverityBadge level={action.priority} />
                  <span style={{ fontSize: 12, color: COLORS.muted }}>📍 {action.area}</span>
                  <span style={{ fontSize: 12, color: COLORS.muted }}>⏱ {action.estimatedUrgency}</span>
                </div>
                <div style={{ fontSize: 13, color: "#333", lineHeight: 1.5 }}>{action.action}</div>
              </div>
            </div>
          ))}
        </div>
      </ReportSection>

      {/* 6. Additional Notes */}
      {s.additionalNotes && s.additionalNotes !== "Not Available" && (
        <ReportSection title="6. Additional Notes" icon="📝" accent="#533ab7">
          <p style={{ margin: 0, fontSize: 14, color: "#444", lineHeight: 1.7 }}>{s.additionalNotes}</p>
        </ReportSection>
      )}

      {/* 7. Missing / Unclear Info */}
      <ReportSection title="7. Missing or Unclear Information" icon="❓" accent="#5f5e5a">
        {s.missingInformation?.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {s.missingInformation.map((item, i) => (
              <div key={i} style={{
                background: "#f1efe8", borderLeft: "3px solid #888",
                borderRadius: "0 6px 6px 0", padding: "8px 14px", fontSize: 13, color: "#555"
              }}>
                {item}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ margin: 0, color: COLORS.muted, fontSize: 14 }}>All required information was present in the documents.</p>
        )}
      </ReportSection>
    </div>
  );
}

export default function DDRSystem() {
  const [inspectionFile, setInspectionFile] = useState(null);
  const [thermalFile, setThermalFile] = useState(null);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("upload");

  const fileToBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const buildMessages = async () => {
    const contentBlocks = [];

    if (inspectionFile) {
      setProgress("Reading inspection document...");
      const b64 = await fileToBase64(inspectionFile);
      const isPdf = inspectionFile.type === "application/pdf";
      const isImage = inspectionFile.type.startsWith("image/");
      if (isPdf) {
        contentBlocks.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } });
      } else if (isImage) {
        contentBlocks.push({ type: "image", source: { type: "base64", media_type: inspectionFile.type, data: b64 } });
      }
      contentBlocks.push({ type: "text", text: `[INSPECTION REPORT - file: ${inspectionFile.name}]` });
    }

    if (thermalFile) {
      setProgress("Reading thermal report...");
      const b64 = await fileToBase64(thermalFile);
      const isPdf = thermalFile.type === "application/pdf";
      const isImage = thermalFile.type.startsWith("image/");
      if (isPdf) {
        contentBlocks.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: b64 } });
      } else if (isImage) {
        contentBlocks.push({ type: "image", source: { type: "base64", media_type: thermalFile.type, data: b64 } });
      }
      contentBlocks.push({ type: "text", text: `[THERMAL REPORT - file: ${thermalFile.name}]` });
    }

    contentBlocks.push({
      type: "text",
      text: `Generate a complete DDR (Detailed Diagnostic Report) from the provided inspection and/or thermal documents above. ${additionalNotes ? `Additional context from operator: ${additionalNotes}` : ""} 

Extract all observations, thermal readings, issues, and findings. Combine information logically, avoid duplication, handle any missing or conflicting details gracefully. Return ONLY the JSON object as specified.`
    });

    return [{ role: "user", content: contentBlocks }];
  };

  const generateReport = async () => {
    if (!inspectionFile && !thermalFile) {
      setError("Please upload at least one document.");
      return;
    }
    setError(null);
    setLoading(true);
    setProgress("Preparing documents...");

    try {
      const messages = await buildMessages();
      setProgress("Sending to AI for analysis...");

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 4000,
          system: SYSTEM_PROMPT,
          messages
        })
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || "API error");
      }

      setProgress("Processing AI response...");
      const data = await response.json();
      const text = data.content.map(b => b.text || "").join("");
      const clean = text.replace(/```json|```/g, "").trim();

      let parsed;
      try {
        parsed = JSON.parse(clean);
      } catch {
        const match = clean.match(/\{[\s\S]*\}/);
        if (match) parsed = JSON.parse(match[0]);
        else throw new Error("Could not parse AI response as JSON.");
      }

      setReport(parsed);
      setActiveTab("report");
    } catch (err) {
      setError(err.message || "Failed to generate report. Please try again.");
    } finally {
      setLoading(false);
      setProgress("");
    }
  };

  const handlePrint = () => window.print();

  const Tab = ({ id, label, icon }) => (
    <button
      onClick={() => setActiveTab(id)}
      style={{
        padding: "10px 20px", border: "none", cursor: "pointer",
        background: activeTab === id ? COLORS.primary : "transparent",
        color: activeTab === id ? "#fff" : COLORS.muted,
        borderRadius: 8, fontWeight: activeTab === id ? 500 : 400,
        fontSize: 14, display: "flex", alignItems: "center", gap: 6,
        transition: "all 0.2s"
      }}
    >
      <span>{icon}</span> {label}
    </button>
  );

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", fontFamily: "Georgia, serif", padding: "0 0 40px" }}>
      {/* Header */}
      <div style={{
        background: COLORS.primary, borderRadius: "0 0 16px 16px",
        padding: "24px 32px 20px", color: "#fff", marginBottom: 24
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 10, background: COLORS.accent,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22
          }}>📋</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>DDR Report Generator</h1>
            <p style={{ margin: "4px 0 0", opacity: 0.65, fontSize: 13 }}>
              Detailed Diagnostic Report — AI-Powered Inspection Analysis
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, padding: "0 0 20px", borderBottom: `1px solid ${COLORS.border}`, marginBottom: 24 }}>
        <Tab id="upload" label="Upload Documents" icon="📂" />
        {report && <Tab id="report" label="Generated Report" icon="📄" />}
      </div>

      {activeTab === "upload" && (
        <div>
          {/* File Upload */}
          <div style={{
            background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}`,
            padding: "24px", marginBottom: 20
          }}>
            <h2 style={{ margin: "0 0 6px", fontSize: 16, color: COLORS.primary }}>Upload Inspection Documents</h2>
            <p style={{ margin: "0 0 20px", color: COLORS.muted, fontSize: 13 }}>
              Upload your site inspection report and/or thermal report. Supports PDF and image files.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: COLORS.primary, marginBottom: 8 }}>
                  Inspection Report
                </div>
                <FileDropZone
                  label="Upload Inspection Report"
                  accept=".pdf,image/*"
                  file={inspectionFile}
                  onFile={setInspectionFile}
                  icon="🔍"
                />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: COLORS.primary, marginBottom: 8 }}>
                  Thermal Report
                </div>
                <FileDropZone
                  label="Upload Thermal Report"
                  accept=".pdf,image/*"
                  file={thermalFile}
                  onFile={setThermalFile}
                  icon="🌡"
                />
              </div>
            </div>
          </div>

          {/* Additional Notes */}
          <div style={{
            background: COLORS.card, borderRadius: 12, border: `1px solid ${COLORS.border}`,
            padding: "24px", marginBottom: 20
          }}>
            <h2 style={{ margin: "0 0 6px", fontSize: 16, color: COLORS.primary }}>Additional Context (Optional)</h2>
            <p style={{ margin: "0 0 12px", color: COLORS.muted, fontSize: 13 }}>
              Provide any extra context: property type, client name, specific concerns.
            </p>
            <textarea
              value={additionalNotes}
              onChange={e => setAdditionalNotes(e.target.value)}
              placeholder="e.g. Residential property, 3 floors. Client concerned about basement dampness and roof insulation. Report for insurance claim purposes."
              style={{
                width: "100%", minHeight: 90, padding: 12, border: `1px solid ${COLORS.border}`,
                borderRadius: 8, fontFamily: "Georgia, serif", fontSize: 13, resize: "vertical",
                background: COLORS.surface, boxSizing: "border-box", lineHeight: 1.5
              }}
            />
          </div>

          {/* How it works */}
          <div style={{
            background: COLORS.surface, borderRadius: 12, padding: "20px 24px", marginBottom: 20,
            border: `1px solid ${COLORS.border}`
          }}>
            <h2 style={{ margin: "0 0 14px", fontSize: 15, color: COLORS.primary }}>How It Works</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
              {[
                ["1", "Upload", "Upload your inspection & thermal PDF/image documents"],
                ["2", "Analyze", "AI extracts observations, thermal data, and issue details"],
                ["3", "Report", "Structured DDR with severity ratings and action plan"],
              ].map(([n, t, d]) => (
                <div key={n} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%", background: COLORS.primary,
                    color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13, fontWeight: 600, flexShrink: 0
                  }}>{n}</div>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 13, color: COLORS.primary }}>{t}</div>
                    <div style={{ fontSize: 12, color: COLORS.muted, lineHeight: 1.5, marginTop: 2 }}>{d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div style={{
              background: "#fcebeb", border: "1px solid #f09595", borderRadius: 8,
              padding: "12px 16px", marginBottom: 16, fontSize: 13, color: COLORS.danger
            }}>
              ⚠ {error}
            </div>
          )}

          <button
            onClick={generateReport}
            disabled={loading || (!inspectionFile && !thermalFile)}
            style={{
              width: "100%", padding: "14px", borderRadius: 10, border: "none",
              background: loading || (!inspectionFile && !thermalFile) ? "#ccc" : COLORS.primary,
              color: "#fff", fontSize: 15, fontWeight: 500, cursor: loading || (!inspectionFile && !thermalFile) ? "not-allowed" : "pointer",
              transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 10
            }}
          >
            {loading ? (
              <>
                <span style={{
                  width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)",
                  borderTop: "2px solid #fff", borderRadius: "50%",
                  display: "inline-block", animation: "spin 0.8s linear infinite"
                }} />
                {progress || "Generating DDR Report..."}
              </>
            ) : (
              <> Generate DDR Report</>
            )}
          </button>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {activeTab === "report" && report && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <div style={{ fontSize: 14, color: COLORS.muted }}>
              Report generated successfully
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => { setReport(null); setActiveTab("upload"); }}
                style={{
                  padding: "8px 16px", border: `1px solid ${COLORS.border}`, borderRadius: 8,
                  background: "transparent", cursor: "pointer", fontSize: 13, color: COLORS.muted
                }}
              >
                ← New Report
              </button>
              <button
                onClick={handlePrint}
                style={{
                  padding: "8px 16px", border: "none", borderRadius: 8,
                  background: COLORS.primary, color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 500
                }}
              >
                🖨 Print / Save PDF
              </button>
            </div>
          </div>
          <DDRReport report={report} />
        </div>
      )}
    </div>
  );
}
