"use client";
import { useState, useRef } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Finding { entity_type: string; original: string; masked: string; }
interface FileResult { filename: string; extracted_text: string; masked_text: string; findings: Finding[]; count: number; }

export default function FileFilter() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<FileResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    const ext = f.name.split(".").pop()?.toLowerCase();
    if (!["pdf","docx","xlsx"].includes(ext || "")) { alert("PDF, DOCX, XLSX만 지원합니다."); return; }
    setFile(f); setResult(null);
  };

  const handleFilter = async () => {
    if (!file) return;
    setLoading(true);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API}/file/filter`, { method: "POST", body: form });
      const data = await res.json();
      if (res.ok) setResult(data); else alert(data.detail || "처리 실패");
    } catch { alert("서버 연결 실패"); }
    finally { setLoading(false); }
  };

  const handleDownload = () => {
    if (!result) return;
    const blob = new Blob([result.masked_text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `masked_${result.filename}.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* 드롭존 */}
      <div
        className={`drop-zone${dragging ? " active" : ""}`}
        style={{ padding: "36px 24px", textAlign: "center", cursor: "pointer" }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
        onClick={() => fileRef.current?.click()}
      >
        <div style={{ fontSize: 32, marginBottom: 10 }}>📄</div>
        <p style={{ fontSize: 13, color: "#6b7a99", marginBottom: 4 }}>PDF, DOCX, XLSX 파일을 드래그하거나 클릭하여 업로드</p>
        <p style={{ fontSize: 11, color: "#b0bcd4" }}>최대 20MB</p>
        {file && (
          <div style={{
            marginTop: 12, display: "inline-flex", alignItems: "center", gap: 6,
            background: "#eef4ff", border: "1px solid #c5d8ff", borderRadius: 8,
            padding: "6px 14px", fontSize: 13, color: "#1a6ef5", fontWeight: 600,
          }}>
            📎 {file.name}
          </div>
        )}
        <input ref={fileRef} type="file" accept=".pdf,.docx,.xlsx" className="hidden"
          onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
      </div>

      <div>
        <button className="btn-primary" onClick={handleFilter} disabled={!file || loading}>
          {loading ? "⏳ 처리 중..." : "🔍 필터링 실행"}
        </button>
      </div>

      {result && (
        <div className="fade-up" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <span className={result.count > 0 ? "badge-red" : "badge-green"}>
              {result.count > 0 ? `⚠️ PII ${result.count}건 탐지됨` : "✅ 개인정보 없음"}
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: "#6b7a99", marginBottom: 6 }}>원본 텍스트</p>
              <div className="result-box" style={{ height: 200 }}>{result.extracted_text || "(텍스트 없음)"}</div>
            </div>
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: "#6b7a99", marginBottom: 6 }}>마스킹된 텍스트</p>
              <div className="result-box" style={{ height: 200 }}>{result.masked_text}</div>
            </div>
          </div>

          {result.findings.length > 0 && (
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#0f1729", marginBottom: 8 }}>탐지 항목</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 160, overflowY: "auto" }}>
                {result.findings.map((f, i) => (
                  <div key={i} className="finding-row">
                    <span style={{ fontFamily: "monospace", color: "#e53535", fontWeight: 700, minWidth: 120 }}>{f.entity_type}</span>
                    <span style={{ color: "#9aa5c0", textDecoration: "line-through" }}>{f.original}</span>
                    <span style={{ color: "#c0c8d8" }}>→</span>
                    <span style={{ fontFamily: "monospace", color: "#0f1729" }}>{f.masked}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <button className="btn-green" onClick={handleDownload}>⬇️ 마스킹 결과 다운로드</button>
          </div>
        </div>
      )}
    </div>
  );
}