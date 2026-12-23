import "./globals.css";
export const metadata = {
  icons: {icon:"/favicon.svg"},
  title: "年到万家｜A Thousand New Year Lights",
  description: "乘一架纸飞机，走过九站，游西湖，拜新年。",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
