// The download moment (P-0285): after Download, a "Then:" card with the SmartScreen steps; on a phone,
// "Copy link for my PC" instead of 71 MB the phone cannot run. Without JavaScript the page is as before.

/** A phone or small tablet: a mobile browser, or a touch-only screen narrower than the laptop layout. */
export function isPhone({ ua = "", coarse = false, width = 1440 } = {}) {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (coarse && width < 820);
}

/** The address to share: the page itself, without a fragment or query. */
export function shareUrl(href) {
  const u = new URL(href);
  return u.origin + u.pathname;
}

/** Wires the page; `win` is the window (a fake one in tests). */
export function setup(win) {
  const doc = win.document;
  const $ = (id) => doc.getElementById(id);
  const then = $("then");
  const showThen = () => {
    then.hidden = false;
    then.classList.add("in");
  };
  $("download").addEventListener("click", showThen);
  $("anyway").addEventListener("click", showThen);

  const phone = isPhone({ ua: win.navigator.userAgent, coarse: win.matchMedia("(pointer: coarse)").matches, width: win.innerWidth });
  if (!phone) return { phone };
  doc.body.classList.add("phone-mode");
  $("phone").hidden = false;
  const url = shareUrl(win.location.href);
  $("url").textContent = url.replace(/^https?:\/\//, "");
  $("copy").addEventListener("click", async () => {
    try {
      if (win.navigator.share) await win.navigator.share({ title: "PowerMon for Windows 11", url });
      else {
        await win.navigator.clipboard.writeText(url);
        $("copied").textContent = "Link copied. Send it to yourself and open it on the laptop.";
      }
    } catch (e) {
      if (e?.name === "AbortError") return; // the share sheet was closed
      $("copied").textContent = "Could not copy: the address is shown beside the button.";
    }
  });
  return { phone };
}

if (typeof window !== "undefined") setup(window);
