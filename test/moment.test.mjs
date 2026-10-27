// Run: node --test test/moment.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isPhone, shareUrl, setup } from "../moment.js";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

// The smallest fake window setup() needs: elements by id with hidden, classList, text and click listeners.
function fakeWindow({ ua = "", coarse = false, width = 1440, share, clipboard } = {}) {
  const els = {};
  for (const [, id, hidden] of html.matchAll(/id="([\w-]+)"([^>]*\bhidden\b)?/g)) {
    const classes = new Set();
    const handlers = {};
    els[id] = {
      hidden: Boolean(hidden), textContent: "",
      classList: { add: (c) => classes.add(c), contains: (c) => classes.has(c) },
      addEventListener: (t, f) => (handlers[t] = f),
      click: () => handlers.click?.(),
    };
  }
  const bodyClasses = new Set();
  return {
    els, bodyClasses,
    win: {
      document: { getElementById: (id) => els[id], body: { classList: { add: (c) => bodyClasses.add(c) } } },
      navigator: { userAgent: ua, share, clipboard },
      matchMedia: () => ({ matches: coarse }),
      innerWidth: width,
      location: { href: "https://vampxlr.github.io/powermon-download/?ref=x#faq" },
    },
  };
}

test("phones are mobile browsers or touch screens narrower than the laptop layout", () => {
  assert.equal(isPhone({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)" }), true);
  assert.equal(isPhone({ ua: "Mozilla/5.0 (Linux; Android 15) Mobile" }), true);
  assert.equal(isPhone({ ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", coarse: true, width: 1280 }), false);
  assert.equal(isPhone({ ua: "Mozilla/5.0 (Windows NT 10.0)", coarse: false, width: 390 }), false);
  assert.equal(isPhone({ coarse: true, width: 390 }), true);
});

test("the shared link is the page, without query or fragment", () => {
  assert.equal(shareUrl("https://vampxlr.github.io/powermon-download/?ref=x#faq"), "https://vampxlr.github.io/powermon-download/");
});

test("the Then: card is hidden until Download is pressed, then shows the SmartScreen steps", () => {
  const { els, win } = fakeWindow();
  assert.equal(els.then.hidden, true);
  assert.equal(setup(win).phone, false);
  assert.equal(els.phone.hidden, true);
  els.download.click();
  assert.equal(els.then.hidden, false);
  assert.match(html, /<div class="then" id="then" hidden[\s\S]*More info[\s\S]*Run anyway/);
});

test("on a phone the primary action copies the link for the PC", async () => {
  let copied = "";
  const { els, win, bodyClasses } = fakeWindow({ ua: "iPhone", clipboard: { writeText: async (t) => (copied = t) } });
  assert.equal(setup(win).phone, true);
  assert.equal(els.phone.hidden, false);
  assert.ok(bodyClasses.has("phone-mode"));
  assert.equal(els.url.textContent, "vampxlr.github.io/powermon-download/");
  await els.copy.click();
  assert.equal(copied, "https://vampxlr.github.io/powermon-download/");
  assert.match(els.copied.textContent, /Link copied/);
  els.anyway.click();
  assert.equal(els.then.hidden, false);
});
