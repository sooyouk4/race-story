"use client";
import { useState } from "react";

/** Copies the address, the old way where the browser refuses the new one. */
async function copy(url: string) {
  try { await navigator.clipboard.writeText(url); return true; } catch { /* refused, or no clipboard on this page */ }
  const box = document.createElement("textarea");
  box.value = url;
  box.style.cssText = "position:fixed;opacity:0";
  document.body.append(box);
  box.select();
  const done = document.execCommand("copy");
  box.remove();
  return done;
}

/** Hands the page's address to the phone's share sheet, or copies it where there is none. */
export function Share() {
  const [said, setSaid] = useState("");
  const share = async () => {
    const url = location.origin + location.pathname;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      // Closing the sheet is not an error; anything else means there was no sheet, so copy instead
      try { return await navigator.share({ title: document.title, url }); } catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    setSaid((await copy(url)) ? "Link copied" : "Copy it from the address bar");
    setTimeout(() => setSaid(""), 2000);
  };
  return <button className="btn plain" onClick={share}><span aria-live="polite">{said || "Share this story"}</span></button>;
}
