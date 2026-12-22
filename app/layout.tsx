import "./globals.css";
export const metadata = {
  title: "年到万家｜A Thousand New Year Lights",
  description: "乘一架纸飞机，去六座城拜年。",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
