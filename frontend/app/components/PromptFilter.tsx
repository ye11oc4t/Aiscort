"use client";
import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

interface Finding {
  entity_type: string;
  label: string;
  original: string;
  masked: string;
  technique: string;
}

interface EntityConfig {
  key: string;
  label: string;
  default: string;
}

const TECHNIQUE_LABELS: Record<string, string> = {
  masking:    "마스킹 (****)",
  delete:     "삭제",
  generalize: "일반화 (30대, 서울 일대)",
  replace:    "대체 ([이름])",
  skip:       "건너뜀",
};

const TECHNIQUE_COLORS: Record<string, string> = {
  masking:    "#1a6ef5",
  delete:     "#e53535",
  generalize: "#f5a623",
  replace:    "#8b5cf6",
  skip:       "#6b7a99",
};

const TECHNIQUE_KR: Record<string, string> = {
  masking:    "마스킹",
  delete:     "삭제",
  generalize: "일반화",
  replace:    "대체",
  skip:       "건너뜀",
};

export default function PromptFilter() {
  const [input, setText] = useState("");
  const [result, setResult] = useState<{ masked: string; findings: Finding[]; count: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [entities, setEntities] = useState<EntityConfig[]>([]);
  const [techniques, setTechniques] = useState<Record<string, string>>({});
  const [showConfig, setShowConfig] = useState(false);

  useEffect(() => {
    fetch(`${API}/prompt/config`)
      .then(r => r.json())
      .then(data => {
        setEntities(data.entities);
        const t: Record<string, string> = {};
        data.entities.forEach((e: EntityConfig) => { t[e.key] = e.default; });
        setTechniques(t);
      })
      .catch(() => {});
  }, []);

  const handleFilter = async () => {
    if (!input.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/prompt/filter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input, techniques }),
      });
      const data = await res.json();
      setResult(data);
    } catch {
      alert("서버 연결 실패");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.masked);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#0f1729", marginBottom: 8 }}>
          LLM에 입력할 텍스트
        </label>
        <textarea
          className="styled-textarea"
          style={{ height: 180 }}
          placeholder="개인정보가 포함된 텍스트를 입력하세요.&#10;예: 홍길동(010-1234-5678) 서울시 강남구 테헤란로 123..."
          value={input}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      {/* 가명처리 설정 토글 */}
      <div>
        <button
          onClick={() => setShowConfig(!showConfig)}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            fontSize: 13, fontWeight: 600, color: "#1a6ef5", cursor: "pointer",
            background: "none", border: "none", padding: 0,
          }}
        >
          ⚙️ 가명처리 기법 설정 {showConfig ? "▲" : "▼"}
        </button>

        {showConfig && (
          <div style={{
            marginTop: 12, background: "#f8fbff", border: "1.5px solid #dde5f8",
            borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 10,
          }}>
            <p style={{ fontSize: 12, color: "#6b7a99", marginBottom: 4 }}>엔티티별 가명처리 기법을 선택하세요</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {entities.map((e) => (
                <div key={e.key} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  background: "white", border: "1px solid #dde5f8", borderRadius: 8, padding: "8px 12px",
                }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#0f1729" }}>{e.label}</span>
                  <select
                    className="styled-select"
                    style={{ width: "auto", fontSize: 11, padding: "4px 8px" }}
                    value={techniques[e.key] || e.default}
                    onChange={(ev) => setTechniques(prev => ({ ...prev, [e.key]: ev.target.value }))}
                  >
                    {Object.entries(TECHNIQUE_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div>
        <button className="btn-primary" onClick={handleFilter} disabled={loading || !input.trim()}>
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

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "#0f1729" }}>처리된 텍스트</span>
              <button
                onClick={handleCopy}
                style={{ fontSize: 12, color: "#1a6ef5", fontWeight: 600, cursor: "pointer", background: "none", border: "none" }}
              >
                {copied ? "✓ 복사됨" : "복사"}
              </button>
            </div>
            <div className="result-box" style={{ minHeight: 80 }}>{result.masked}</div>
          </div>

          {result.findings.length > 0 && (
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#0f1729", marginBottom: 8 }}>탐지 항목</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {result.findings.map((f, i) => (
                  <div key={i} className="finding-row">
                    <span style={{
                      fontSize: 11, fontWeight: 700, color: "white",
                      background: TECHNIQUE_COLORS[f.technique] || "#6b7a99",
                      borderRadius: 4, padding: "2px 6px", minWidth: 40, textAlign: "center"
                    }}>
                      {TECHNIQUE_KR[f.technique] || f.technique}
                    </span>
                    <span style={{ fontSize: 11, color: "#6b7a99", fontWeight: 600 }}>{f.label}</span>
                    <span style={{ fontFamily: "monospace", color: "#9aa5c0", textDecoration: "line-through" }}>{f.original}</span>
                    <span style={{ color: "#c0c8d8" }}>→</span>
                    <span style={{ fontFamily: "monospace", color: "#0f1729" }}>{f.masked || "(삭제됨)"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}