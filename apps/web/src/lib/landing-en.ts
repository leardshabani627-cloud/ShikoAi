import type { LandingText } from "./landing-messages";

export const LANDING_EN: LandingText = {
  hero: {
    label: "Free · no sign-up",
    title: ["FROM ONE IDEA", "TO A FINISHED VIDEO"],
    sub: "Write one idea. ShikoAi researches it, writes it, voices it and builds it in 3D: a vertical video up to 30 seconds, ready to post.",
    makeVideo: "Make a video",
    fixed: ["9:16 · 1080p", "Voice · music · captions"],
    chips: ["History", "What if…", "Science"],
  },
  how: {
    title: "How it works",
    steps: [
      { title: "Write your idea", body: "A moment in history, a what-if, a question about science. One sentence is enough." },
      {
        title: "ShikoAi makes it",
        body: "It finds the facts, writes the script, records the voice, builds the 3D scenes and checks every shot. It takes a few minutes.",
      },
      { title: "Download and post", body: "Get the vertical video and a ready caption with hashtags and sources." },
    ],
  },
  features: {
    title: "What every video gets",
    proof: "From a real ShikoAi video",
    mix: "Voice · music · effects",
    rows: [
      {
        kicker: "Facts or fiction",
        title: "Real facts, sources in the caption",
        body: "For real events ShikoAi looks up the facts first. Sources go in the caption, never on the video, and anything without a source is marked as legend. What-ifs are told as fiction.",
      },
      { kicker: "Voice", title: "A voice, with captions on every word", body: "A clear narrator reads the script, and the captions follow each word as it is spoken." },
      {
        kicker: "3D scenes",
        title: "Scenes built for your story",
        body: "Places, armies, cities and skies are built in 3D for each video, with cinematic camera moves.",
      },
      {
        kicker: "Sound",
        title: "Music and effects, mixed for social",
        body: "The music and effects are made for the video and mixed to −14 LUFS, the loudness Reels, TikTok and Shorts expect.",
      },
    ],
  },
  faq: {
    title: "Questions",
    items: [
      { q: "Is it free?", a: "Yes. ShikoAi runs on a shared free daily limit, so on a busy day it may ask you to try again tomorrow." },
      { q: "Do I need an account?", a: "No. There is no sign-up. Your videos are listed in this browser." },
      {
        q: "How long are the videos?",
        a: "Up to 30 seconds, vertical 9:16 in 1080×1920. You choose 15, 20 or 30 s; the voice decides the exact length.",
      },
      { q: "How long does it take?", a: "Usually a few minutes. You can leave the page: the video keeps going." },
      { q: "Which languages?", a: "The site is in Shqip and English. The videos are narrated in English for now." },
      {
        q: "Is everything in the video true?",
        a: "For real events ShikoAi only states what its sources back; the rest is marked as legend. The sources are in the caption, so you can check them.",
      },
    ],
  },
};
