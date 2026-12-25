import type { Metadata } from "next";
import mark from "../components/brand-mark.svg";
import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import "./auth.css";
import "./desk.css";
import "./dialogs.css";
import "./overview.css";
import "./workspaces.css";
import "./directories.css";

export const metadata: Metadata = {
  title: "CareFlow | Clinical operations workstation",
  icons: { icon: mark.src },
  description: "A fictional full-stack hospital operations system for portfolio demonstration.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
