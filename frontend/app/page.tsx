"use client";
import { useState } from "react";
import PromptFilter from "./components/PromptFilter";
import FileFilter from "./components/FileFilter";
import ImageFilter from "./components/ImageFilter";

const TABS = [
  { id: "prompt", label: "프롬프트 필터링", icon: "✏️" },
  { id: "file",   label: "파일 필터링",     icon: "📄" },
  { id: "image",  label: "이미지 필터링",   icon: "🖼️" },
];

export default function Home() {
  const [tab, setTab] = useState("prompt");

  return (
    <main style={{ minHeight: "100vh", padding: "0 0 60px" }}>
      <header style={{
        background: "white", borderBottom: "1px solid #dde5f8",
        padding: "0 40px", height: 64, display: "flex", alignItems: "center",
        justifyContent: "space-between", boxShadow: "0 1px 12px rgba(26,110,245,0.07)",
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
          <span style={{ color: "#1a6ef5", fontWeight: 800, fontSize: 22 }}>Ai</span>
          <span style={{ color: "#0f1729", fontWeight: 800, fontSize: 22 }}>scort</span>
          <span style={{
            marginLeft: 10, background: "linear-gradient(135deg,#1a6ef5,#0d4bc4)",
            color: "white", fontSize: 10, fontWeight: 700, padding: "3px 8px",
            borderRadius: 20, letterSpacing: "0.05em",
          }}>PII FILTER</span>
        </div>
        <span style={{ fontSize: 12, color: "#6b7a99" }}>멀티모달 LLM 민감정보 보호</span>
      </header>

      <div style={{ maxWidth: 860, margin: "0 auto", padding: "40px 24px 0" }}>
        <div style={{ marginBottom: 32, textAlign: "center" }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0f1729", lineHeight: 1.3, marginBottom: 8 }}>
            LLM에 입력하기 전,<br />
            <span style={{ color: "#1a6ef5" }}>개인정보를 자동으로 필터링</span>하세요
          </h1>
          <p style={{ fontSize: 14, color: "#6b7a99" }}>텍스트 · 파일 · 이미지 속 PII를 탐지하고 마스킹합니다</p>
        </div>

        <div style={{
          display: "flex", gap: 8, marginBottom: 24,
          background: "white", padding: 6, borderRadius: 14,
          border: "1px solid #dde5f8", boxShadow: "0 2px 8px rgba(26,110,245,0.05)",
          width: "fit-content",
        }}>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`tab-btn${tab === t.id ? " active" : ""}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="card" style={{ padding: 32 }}>
          {tab === "prompt" && <PromptFilter />}
          {tab === "file"   && <FileFilter />}
          {tab === "image"  && <ImageFilter />}
        </div>
      </div>
    </main>
  );
}