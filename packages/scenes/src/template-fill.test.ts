import { describe, expect, it } from "vitest";
import { escapeHtml, trustedHtml } from "./html-escape";
import { fillTemplate } from "./template-fill";

describe("escapeHtml", () => {
  it("escapes every character that can start markup or end an attribute", () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe(
      "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;",
    );
  });

  it("leaves ordinary text alone", () => {
    expect(escapeHtml("Çaj Mali – 100 g, 650 Lekë")).toBe("Çaj Mali – 100 g, 650 Lekë");
  });
});

describe("fillTemplate", () => {
  it("escapes text slots, so product data cannot inject HTML", () => {
    const html = fillTemplate("<h1>{{name}}</h1>", { name: "<img src=x onerror=alert(1)>" });

    expect(html).toBe("<h1>&lt;img src=x onerror=alert(1)&gt;</h1>");
  });

  it("escapes attribute slots, so a value cannot close the attribute", () => {
    const html = fillTemplate('<img src="{{src}}">', { src: 'a.jpg" onerror="alert(1)' });

    expect(html).toBe('<img src="a.jpg&quot; onerror=&quot;alert(1)">');
  });

  it("puts trusted markup into raw slots unchanged", () => {
    const html = fillTemplate("<div>{{{logo}}}</div>", { logo: { trusted: trustedHtml('<img id="logo">') } });

    expect(html).toBe('<div><img id="logo"></div>');
  });

  it("refuses plain text in a raw slot and markup in a text slot", () => {
    expect(() => fillTemplate("{{{logo}}}", { logo: "<b>x</b>" })).toThrow(/trusted markup only/);
    expect(() => fillTemplate("{{name}}", { name: { trusted: trustedHtml("<b>x</b>") } })).toThrow(
      /plain text/,
    );
  });

  it("fails on a slot without a value and on a value without a slot", () => {
    expect(() => fillTemplate("{{name}} {{price}}", { name: "A" })).toThrow(/\{\{price\}\} has no value/);
    expect(() => fillTemplate("{{name}}", { name: "A", nmae: "B" })).toThrow(/nmae/);
  });
});
