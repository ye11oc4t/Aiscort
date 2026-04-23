import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIscort - PII 필터",
  description: "멀티모달 LLM 대응 민감정보 필터링 서비스",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}