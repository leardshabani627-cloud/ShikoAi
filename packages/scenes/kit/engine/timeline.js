// The one paused GSAP timeline for the HTML layer: the hook on frame 0, each shot's overlay (date, name, number,
// legend stamp, WAIT beat, big word), flashes on booms and thunder, word-by-word captions with the current word in
// the accent colour, and the end card. All text is set with textContent, never as HTML.
{
  const WORDS = window.WORDS, SEG = window.SEGMENTS, SHOTS = window.SHOTS, HITS = window.HITS || {}, VIDEO = window.VIDEO;
  const DURATION = VIDEO.duration, ACCENT = "#e41e20", INK = "#f6f0e4";
  const HOOK_OFF = (SEG[1] ? SEG[1].start : SHOTS[1] ? SHOTS[1].t : 3) - 0.25;
  const END_AT = Math.min(SEG[SEG.length - 1].end + 0.25, DURATION - 1.2);
  const tl = gsap.timeline({ paused: true });
  const later = { immediateRender: false };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const show = (node, t0, t1, from) => {
    tl.fromTo(node, from || { opacity: 0, y: 24 }, Object.assign({ opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "power3.out" }, later), t0);
    tl.to(node, Object.assign({ opacity: 0, duration: 0.22, ease: "power2.in" }, later), Math.max(t0 + 0.5, t1 - 0.22));
  };
  const punch = { opacity: 0, scale: 1.25 };

  function hook() {
    const box = document.getElementById("hook"), words = VIDEO.hook.split(/\s+/).filter(Boolean);
    const long = VIDEO.hook.length > 34, max = long ? 15 : 12;
    box.style.fontSize = long ? "80px" : "100px";
    const lines = []; let cur = "";
    words.forEach((w, i) => { const last = i === words.length - 1; if (last) { if (cur) lines.push(cur); lines.push(w); return; } if (cur && (cur + " " + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; });
    lines.forEach((line, i) => box.appendChild(el("span", i === lines.length - 1 ? "red" : "", line)));
    const off = HOOK_OFF;
    tl.set(box, { opacity: 1 }, 0);
    tl.to(box, Object.assign({ opacity: 0, duration: 0.25 }, later), off);
  }

  function counter(box, text, t0) {
    const digits = text.replace(/[^0-9]/g, ""), to = Number(digits), comma = text.includes(",");
    if (!digits || to > 1e9 || /[^0-9,.\s]/.test(text)) { box.textContent = text; return; }
    const steps = 22, dur = 0.8;
    for (let k = 0; k <= steps; k += 1) {
      const s = el("span", "", comma ? Math.round((to * k) / steps).toLocaleString("en-US") : String(Math.round((to * k) / steps)));
      box.appendChild(s); const on = t0 + (dur * k) / steps; tl.set(s, { opacity: 1 }, on); if (k < steps) tl.set(s, { opacity: 0 }, on + dur / steps);
    }
  }

  function overlay(shot) {
    const o = shot.overlay, t0 = Math.max(shot.t + 0.1, HOOK_OFF + 0.3), t1 = Math.min(shot.end - 0.05, END_AT - 0.35), root = document.getElementById("overlays");
    if (o.kind === "wait" || o.kind === "big-word") {
      const n = el("h2", "t " + o.kind, o.text); root.appendChild(n);
      if (o.text.length > 7) n.style.fontSize = Math.max(90, Math.round(190 * 7 / o.text.length)) + "px";
      tl.fromTo(n, { opacity: 0, scale: 1.08 }, Object.assign({ opacity: 1, scale: 1, duration: 0.2 }, later), t0);
      tl.set(n, { opacity: 0 }, t1);
      return;
    }
    if (o.kind === "legend") { const n = el("div", "t legend"); n.appendChild(el("span", "", o.text)); root.appendChild(n); tl.fromTo(n, { opacity: 0, scale: 1.6, rotation: -6 }, Object.assign({ opacity: 1, scale: 1, rotation: -3, duration: 0.3, ease: "back.out(2)" }, later), t0); tl.to(n, Object.assign({ opacity: 0, duration: 0.2 }, later), t1 - 0.2); return; }
    const n = el("div", "t tag " + o.kind); root.appendChild(n);
    if (o.kind === "number") {
      const big = el("div", "big num"); if (o.text.length > 7) big.style.fontSize = Math.round(190 * 7 / o.text.length) + "px";
      n.appendChild(big); counter(big, o.text, t0); if (o.sub) n.appendChild(el("i", "", o.sub)); show(n, t0, t1, punch); return;
    }
    if (o.sub) n.appendChild(el("small", "", o.sub));
    n.appendChild(el("b", "", o.text));
    show(n, t0, t1, o.kind === "name" ? punch : undefined);
  }

  function captions(endAt) {
    const box = document.getElementById("captions");
    SEG.forEach((seg, li) => {
      const words = WORDS.filter((w) => w.line === li + 1);
      if (li === 0 || words.length <= 1) return;
      const chunks = []; let cur = [];
      words.forEach((w) => { cur.push(w); if (/[.!?,;:]$/.test(w.w) || cur.length >= 4) { chunks.push(cur); cur = []; } });
      if (cur.length) chunks.push(cur);
      for (let i = 0; i < chunks.length - 1; i += 1) if (chunks[i + 1].length === 1 && chunks[i].length <= 3 && !/[.!?]$/.test(chunks[i][chunks[i].length - 1].w)) { chunks.splice(i, 2, chunks[i].concat(chunks[i + 1])); i -= 1; }
      const next = li < SEG.length - 1 ? SEG[li + 1].start - 0.05 : DURATION;
      chunks.forEach((c, i) => {
        const p = el("p", "caption"); c.forEach((w, k) => { if (k) p.appendChild(document.createTextNode(" ")); p.appendChild(el("span", "", w.w)); }); box.appendChild(p);
        const end = i < chunks.length - 1 ? chunks[i + 1][0].s : Math.min(seg.end + 0.4, next, endAt - 0.3);
        tl.fromTo(p, { opacity: 0, y: 10 }, Object.assign({ opacity: 1, y: 0, duration: 0.12, ease: "power2.out" }, later), c[0].s);
        tl.set(p, { opacity: 0 }, end);
        p.querySelectorAll("span").forEach((s, k) => { tl.set(s, { color: ACCENT }, c[k].s); tl.set(s, { color: INK }, k < c.length - 1 ? c[k + 1].s : end); });
      });
    });
  }

  hook();
  SHOTS.forEach((shot) => { if (shot.overlay && shot.t + 0.6 < END_AT && Math.max(shot.t, HOOK_OFF + 0.3) + 0.8 < shot.end) overlay(shot); });
  (HITS.boom || []).forEach((h) => tl.fromTo("#flash", { opacity: 0.45 }, Object.assign({ opacity: 0, duration: 0.3 }, later), h));
  (HITS.thunder || []).forEach((h) => tl.fromTo("#flash", { opacity: 0.4 }, Object.assign({ opacity: 0, duration: 0.45 }, later), h));
  const endAt = END_AT;
  document.querySelector("#end b").textContent = VIDEO.title;
  tl.fromTo("#endbg", { opacity: 0 }, Object.assign({ opacity: 1, duration: 0.5 }, later), endAt - 0.3);
  tl.fromTo("#end", { opacity: 0, y: 24 }, Object.assign({ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }, later), endAt);
  captions(endAt);
  tl.set({}, {}, DURATION);
  window.__timelines = window.__timelines || {};
  window.__timelines["main"] = tl;
  tl.seek(0);
}
