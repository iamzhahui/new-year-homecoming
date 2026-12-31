import "./globals.css";

const url = "https://nian.iamzhahui.cn/";
const title = "年到万家｜A Thousand New Year Lights";
const description = "免费的 3D 新春网页游戏。去西湖划船、在禾木寻羊、逛广州花市，在九座城里找 144 盏灯。支持手机和电脑，可邀朋友双人同游西湖。";
const image = url + "places/hongcun/moon-letter.webp";

export const metadata = {
  icons: { icon: "/favicon.svg" },
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    type: "website", url, title, description, locale: "zh_CN",
    siteName: "年到万家",
    images: [{ url: image, width: 1672, height: 941, alt: "月下的宏村，一盏鱼灯飞过白墙与水面" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org", "@type": "VideoGame",
          name: "年到万家", alternateName: "A Thousand New Year Lights",
          url, description, image,
          inLanguage: ["zh-CN", "en"], gamePlatform: "Web browser",
          trailer: {
            "@type": "VideoObject", name: "年到万家 · 九城寻灯",
            description: "从阿勒泰禾木的雪夜到杭州西湖，24 秒看遍九城新春游戏画面。",
            thumbnailUrl: url + "nian-poster.jpg", contentUrl: url + "nian-trailer.mp4",
            uploadDate: "2027-01-01", duration: "PT24S", inLanguage: "zh-CN",
          },
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "CNY", url },
        }) }} />
      </body>
    </html>
  );
}
