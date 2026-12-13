import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MashupVault — DJ Hook Radio (Real Songs, No Ads)",
  description:
    "Multilingual viral DJ radio: 2,597 real songs (Hindi, Nepali, English, Punjabi + more) played as 30-second main-hook previews with beat-matched DJ transitions and 3-band EQ — no video player, no ads. Wedding, party and late-night occasion mixes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://is1-ssl.mzstatic.com" />
        <link rel="preconnect" href="https://audio-ssl.itunes.apple.com" />
      </head>
      <body className="bg-[#0B0D14] antialiased">{children}</body>
    </html>
  );
}
