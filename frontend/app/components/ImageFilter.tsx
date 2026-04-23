"use client";
import { useState, useRef } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface ImageResult {
  image_base64: string; face_count: number; pii_count: number;
  pii_findings: { entity_type: string; original: string; masked: string }[];
  metadata_removed: boolean; ocr_text: string;
}

export default function ImageFilter() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [blurMode, setBlurMode] = useState("face");
  const [piiMode, setPiiMode] = useState("blackbox");
  const [removeMeta, setRemoveMeta] = useState(true);
  const [result, setResult] = useState<ImageResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    const ext = f.name.split(".").pop()?.toLowerCase();
    if (!["jpg","jpeg","png"].includes(ext || "")) { alert("JPG, PNG만 지원합니다."); return; }
    setFile(f); setResult(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  };

  const handleFilter = async () => {
    if (!file) return;
    setLoading(true);
    const form = new FormData();
    form.append("file", file);
    form.append("blur_mode", blurMode);
    form.append("pii_mode", piiMode);
    form.append("remove_metadata", String(removeMeta));
    try {
      const res = await fetch(`${API}/image/filter`, { method: "POST", body: form });
      const data = await res.json();
      if (res.ok) setResult(data); else alert(data.detail || "처리 실패");
    } catch { alert("서버 연결 실패"); }
    finally { setLoading(false); }
  };

  const handleDownload = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = `data:image/png;base64,${result.image_base64}`;
    a.download = `masked_${file?.name || "image"}.png`; a.click();
  };

  const optionStyle = { display: "flex", flexDirection: "column" as const, gap: 6 };
  const labelStyle = { fontSize: 12, fontWeight: 600, color: "#6b7a99" };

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
        <div style={{ fontSize: 32, marginBottom: 10 }}>🖼️</div>
        <p style={{ fontSize: 13, color: "#6b7a99", marginBottom: 4 }}>JPG, PNG 이미지를 드래그하거나 클릭하여 업로드</p>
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
        <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png" className="hidden"
          onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
      </div>

      {/* 옵션 */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
        <div style={optionStyle}>
          <label style={labelStyle}>얼굴 블러</label>
          <select className="styled-select" value={blurMode} onChange={(e) => setBlurMode(e.target.value)}>
            <option value="none">없음</option>
            <option value="face">얼굴만 블러</option>
            <option value="background">배경만 블러</option>
          </select>
        </div>
        <div style={optionStyle}>
          <label style={labelStyle}>텍스트 PII 처리</label>
          <select className="styled-select" value={piiMode} onChange={(e) => setPiiMode(e.target.value)}>
            <option value="blackbox">블랙박스</option>
            <option value="none">없음</option>
          </select>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: 4 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, color: "#0f1729", fontWeight: 500 }}>
            <input type="checkbox" checked={removeMeta} onChange={(e) => setRemoveMeta(e.target.checked)}
              style={{ accentColor: "#1a6ef5", width: 16, height: 16 }} />
            메타데이터 삭제
          </label>
        </div>
      </div>

      <div>
        <button className="btn-primary" onClick={handleFilter} disabled={!file || loading}>
          {loading ? "⏳ 처리 중..." : "🔍 필터링 실행"}
        </button>
      </div>

      {/* 이미지 비교 */}
      {(preview || result) && (
        <div className="fade-up" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div>
            <p style={{ fontSize: 12, fontWeight: 600, color: "#6b7a99", marginBottom: 8 }}>원본</p>
            {preview && <img src={preview} style={{ width: "100%", borderRadius: 12, border: "1px solid #dde5f8" }} alt="원본" />}
          </div>
          <div>
            <p style={{ fontSize: 12, fontWeight: 600, color: "#6b7a99", marginBottom: 8 }}>처리 결과</p>
            {result ? (
              <>
                <img
                  src={`data:image/png;base64,${result.image_base64}`}
                  style={{ width: "100%", borderRadius: 12, border: "1px solid #dde5f8" }}
                  alt="처리됨"
                />
                <div style={{ marginTop: 10, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {result.face_count > 0 && (
                    <span style={{ background: "#fffbea", color: "#b45309", border: "1px solid #fde68a", borderRadius: 20, padding: "3px 10px", fontSize: 11, fontWeight: 600 }}>
                      👤 얼굴 {result.face_count}개
                    </span>
                  )}
                  {result.pii_count > 0 && (
                    <span className="badge-red">⚠️ PII {result.pii_count}건</span>
                  )}
                  {result.metadata_removed && (
                    <span className="badge-green">✅ 메타데이터 제거</span>
                  )}
                </div>
              </>
            ) : (
              <div style={{
                width: "100%", aspectRatio: "4/3", background: "#f8fbff",
                borderRadius: 12, border: "2px dashed #dde5f8",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#b0bcd4", fontSize: 13,
              }}>
                필터링 후 표시됩니다
              </div>
            )}
          </div>
        </div>
      )}

      {result && (
        <div>
          <button className="btn-green" onClick={handleDownload}>⬇️ 처리된 이미지 다운로드</button>
        </div>
      )}
    </div>
  );
}