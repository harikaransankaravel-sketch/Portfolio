import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Figtree, Inter, Kumar_One, Oswald } from "next/font/google";
import { AudioProvider } from "@/components/AudioProvider";
import { SITE_CONFIG } from "@/data/portfolio";
import "./globals.css";

const oswald = Oswald({
  subsets: ["latin"],
  variable: "--font-oswald",
  display: "swap",
});

const kumarOne = Kumar_One({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-kumar-one",
  display: "swap",
});

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

const bebasNeue = Bebas_Neue({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-bebas-neue",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: SITE_CONFIG.title,
  description: SITE_CONFIG.description,
  openGraph: {
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
};

const fontVariables = [
  oswald.variable,
  kumarOne.variable,
  figtree.variable,
  bebasNeue.variable,
  inter.variable,
].join(" ");

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fontVariables}>
      <head>
        {/* Every load (including a refresh) starts at the top so the hero intro plays:
            stop the browser restoring the previous scroll position. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if('scrollRestoration' in history)history.scrollRestoration='manual';",
          }}
        />
      </head>
      <body>
        <AudioProvider>{children}</AudioProvider>
      </body>
    </html>
  );
}
