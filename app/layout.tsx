import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MashupVault — Viral Mashup Radio DJ",
  description:
    "Multilingual viral music & mashup radio. Pick Hindi, Nepali, English + more, set the mood (wedding, party, late night…), and let the AI DJ crossfade 1,000+ YouTube / TikTok / Instagram viral mashups.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#0B0D14] antialiased">{children}</body>
    </html>
  );
}
