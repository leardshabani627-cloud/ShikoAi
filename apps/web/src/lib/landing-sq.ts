import type { LandingText } from "./landing-messages";

export const LANDING_SQ: LandingText = {
  hero: {
    label: "Falas · pa regjistrim",
    title: ["NGA NJË IDE", "TE NJË VIDEO E GATSHME"],
    sub: "Shkruaj një ide. ShikoAi e kërkon, e shkruan, i jep zë dhe e ndërton në 3D: një video vertikale deri në 30 sekonda, gati për t'u postuar.",
    makeVideo: "Bëj një video",
    fixed: ["9:16 · 1080p", "Zë · muzikë · titra"],
    chips: ["Histori", "Po sikur…", "Shkencë"],
  },
  how: {
    title: "Si funksionon",
    steps: [
      { title: "Shkruaj idenë", body: "Një ngjarje historike, një „po sikur“, një pyetje shkencore. Mjafton një fjali." },
      {
        title: "ShikoAi e bën",
        body: "Gjen faktet, shkruan skenarin, regjistron zërin, ndërton skenat 3D dhe kontrollon çdo pamje. Zgjat disa minuta.",
      },
      { title: "Shkarko dhe posto", body: "Merr videon vertikale dhe një përshkrim të gatshëm me hashtag-ë dhe burime." },
    ],
  },
  features: {
    title: "Çfarë ka çdo video",
    proof: "Nga një video e vërtetë e ShikoAi",
    mix: "Zë · muzikë · efekte",
    rows: [
      {
        kicker: "Fakte apo trillim",
        title: "Fakte të vërteta, burimet në përshkrim",
        body: "Për ngjarje të vërteta, ShikoAi kërkon së pari faktet. Burimet shkojnë në përshkrim, kurrë në video, dhe çdo gjë pa burim shënohet si legjendë. Skenarët „po sikur“ tregohen si trillim.",
      },
      { kicker: "Zëri", title: "Një zë, me titra për çdo fjalë", body: "Një narrator i qartë lexon skenarin dhe titrat ndjekin çdo fjalë ndërsa thuhet." },
      {
        kicker: "Skena 3D",
        title: "Skena të ndërtuara për historinë tënde",
        body: "Vende, ushtri, qytete dhe qiej ndërtohen në 3D për çdo video, me lëvizje kinematografike të kamerës.",
      },
      {
        kicker: "Tingulli",
        title: "Muzikë dhe efekte, gati për rrjetet sociale",
        body: "Muzika dhe efektet bëhen për videon dhe përzihen në −14 LUFS, fortësia që presin Reels, TikTok dhe Shorts.",
      },
    ],
  },
  faq: {
    title: "Pyetje",
    items: [
      { q: "A është falas?", a: "Po. ShikoAi punon me një limit ditor falas të përbashkët, ndaj në një ditë të ngarkuar mund të të kërkojë të provosh nesër." },
      { q: "A më duhet llogari?", a: "Jo. Nuk ka regjistrim. Videot e tua listohen në këtë shfletues." },
      {
        q: "Sa të gjata janë videot?",
        a: "Deri në 30 sekonda, vertikale 9:16 në 1080×1920. Ti zgjedh 15, 20 ose 30 s; zëri vendos gjatësinë e saktë.",
      },
      { q: "Sa zgjat?", a: "Zakonisht disa minuta. Mund ta lësh faqen: videoja vazhdon." },
      { q: "Në cilat gjuhë?", a: "Faqja është në shqip dhe anglisht. Për momentin videot tregohen në anglisht." },
      {
        q: "A është gjithçka e vërtetë në video?",
        a: "Për ngjarje të vërteta, ShikoAi thotë vetëm atë që e mbështesin burimet; pjesa tjetër shënohet si legjendë. Burimet janë në përshkrim, që t'i kontrollosh.",
      },
    ],
  },
};
