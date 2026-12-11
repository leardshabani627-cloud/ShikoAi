import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "Privacy · ShikoAi", description: "What happens to the prompt you type and the videos you make." };

export default function PrivacyPage() {
  return <InfoPage page="privacy" />;
}
