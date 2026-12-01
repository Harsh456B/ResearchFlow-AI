import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "ResearchFlow AI",
  title: {
    default: "ResearchFlow AI | Research publication workspace",
    template: "%s | ResearchFlow AI",
  },
  description: "Track manuscripts, publication milestones, and reviewer revisions in one focused research workspace.",
  icons: { icon: "/icon.svg", shortcut: "/icon.svg", apple: "/icon.svg" },
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
