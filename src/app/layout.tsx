import type { Metadata } from "next";
import localFont from "next/font/local";
import { Anton } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { FavoritesProvider } from "@/components/favorites/FavoritesProvider";

const pretendard = localFont({
  src: "../../node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-anton",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://offup.co.kr"),
  title: { default: "OFF UP", template: "%s | OFF UP" },
  description: "오프라인 팝업·축제·신규 브랜드 알림과 온라인 핫딜을 한 곳에 모은 플랫폼",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "OFF UP",
    title: "OFF UP",
    description: "오프라인 팝업·축제·신규 브랜드 알림과 온라인 핫딜을 한 곳에 모은 플랫폼",
    images: ["/logo.png"],
  },
  verification: {
    google: "xVSnYlN7SRUj2lG3jzKSPRcyMslZZZkYItyGNt3qodQ",
    other: { "naver-site-verification": "0ce8602de4e70aea08ce357e9285f62224f22b76" },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} ${anton.variable}`}>
      <body>
        <AuthProvider>
          <FavoritesProvider>{children}</FavoritesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
