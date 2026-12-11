import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = { title: "About · ShikoAi", description: "What ShikoAi is and how it makes a video from one prompt." };

export default function AboutPage() {
  return <InfoPage page="about" />;
}
