      // ---------- tracking helpers: letter-spacing is faked with per-glyph x (sub-pixel smooth) ----------
      const CH = (el) => Array.from(el.querySelectorAll(".ch"));
      const FS = (el) => parseFloat(getComputedStyle(el).fontSize);
      const sx = (el, em) => { const n = CH(el).length, m = (n - 1) / 2, f = FS(el); return (i) => (i - m) * em * f; };
      // enter: wide tracking collapses in, blur clears
      function trackIn(el, t, dur, fromEm, fade = true) {
        tl.fromTo(CH(el), { x: sx(el, fromEm) }, { x: 0, duration: dur, ease: "expo.out" }, t);
        if (fade) tl.fromTo(el, { opacity: 0, filter: "blur(14px)" }, { opacity: 1, filter: "blur(0px)", duration: dur * 0.75, ease: "power2.out" }, t);
      }
      const drift = (el, t, dur, em) => tl.to(CH(el), { x: sx(el, em), duration: dur, ease: "none" }, t);
      function trackOut(el, t, dur, em, fade = true) {
        tl.to(CH(el), { x: sx(el, em), duration: dur, ease: "power2.in" }, t);
        if (fade) tl.to(el, { opacity: 0, filter: "blur(10px)", duration: dur, ease: "power2.in" }, t);
      }

      // ---------- intro: cover on screen from frame 0 (thumbnail), then dissolves into the scene ----------
      tl.fromTo("#bgBlur", { scale: 1.12 }, { scale: 1, duration: 8, ease: "none" }, 0);
      tl.fromTo("#cover", { scale: 1 }, { scale: 1.05, duration: 5.6, ease: "none" }, 0);
      trackIn(document.getElementById("introCap"), 0.8, 2.4, 1.0);
      trackOut(document.getElementById("introCap"), 5.0, 1.0, 0.6);
      tl.to("#cover", { opacity: 0, scale: 1.32, filter: "blur(10px)", duration: 1.5, ease: "power2.in" }, 5.6);
      tl.to("#bgWrap", { opacity: 1, duration: 1.8, ease: "power1.inOut" }, 5.9);
      tl.to("#bgBlur", { opacity: 0, duration: 1.2 }, 6.8);
      tl.fromTo("#bg", { scale: 1 }, { scale: 1.09, duration: C.TOTAL - 5.9, ease: "none" }, 5.9);
      for (let t = 6; t + 6 <= C.LYR_END; t += 6) {
        tl.to("#sun", { opacity: 0.6, duration: 3, ease: "sine.inOut" }, t);
        tl.to("#sun", { opacity: 1, duration: 3, ease: "sine.inOut" }, t + 3);
      }
      document.querySelectorAll(".hud").forEach((h, i) => { trackIn(h, C.INTRO - 1 + i * 0.25, 2.4, 0.7); trackOut(h, C.LYR_END, 2, 0.4); });
      tl.to("#prog", { opacity: 1, duration: 1 }, C.INTRO - 1);
      tl.fromTo("#progFill", { scaleX: 0 }, { scaleX: 1, duration: C.T_END - C.INTRO, ease: "none" }, C.INTRO);
      tl.to("#prog", { opacity: 0, duration: 2 }, C.T_END - 1);

      // ---------- lyric cards ----------
      // entry length adapts to how long the card stays (fast verses get snappier tracking)
      function line(el, a, end) {
        const out = Math.min(C.OUT, (end - a) * 0.22);
        const ent = Math.max(0.6, Math.min(2.2, (end - out - a) * 0.6));
        const hold = end - out - (a + ent);
        if (el.classList.contains("em")) {
          const ch = CH(el), each = Math.min(0.035, ent * 0.4 / ch.length);
          trackIn(el, a, ent, 0.42, false);
          tl.fromTo(ch, { opacity: 0, y: 16, scale: 1.5, filter: "blur(12px)" },
                        { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: Math.min(1.1, ent * 0.6), ease: "power3.out", stagger: { each, from: "center" } }, a);
          if (hold > 0.05) drift(el, a + ent, hold, 0.06);
          tl.to(ch, { opacity: 0, y: -10, filter: "blur(10px)", duration: out * 0.8, ease: "power2.in", stagger: { each: out * 0.2 / ch.length, from: "edges" } }, end - out);
          trackOut(el, end - out, out, 0.3, false);
        } else {
          trackIn(el, a, ent, 0.55);
          if (hold > 0.05) drift(el, a + ent, hold, 0.05);
          trackOut(el, end - out, out, 0.32);
        }
      }
      function card(sel, t1, t2, end) {
        const c = document.querySelector(sel), L = c.querySelectorAll(".ln");
        line(L[0], t1, end); line(L[1], t2, end);
        const r = c.querySelector(".rule"), out = Math.min(C.OUT, (end - t1) * 0.22);
        tl.fromTo(r, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: Math.min(2.2, (end - t1) * 0.4), ease: "expo.out", immediateRender: false }, t1 + 0.3);
        tl.to(r, { scaleX: 0.2, opacity: 0, duration: out, ease: "power2.in" }, end - out);
      }
      {{CARDJS}}

      // ---------- finale ----------
      const $ = (id) => document.getElementById(id);
      tl.to("#dim", { opacity: 0.8, duration: 3.5, ease: "power2.inOut" }, C.LYR_END - 0.6);
      tl.to("#sun", { opacity: 0.2, duration: 3 }, C.LYR_END + 0.1);
      trackIn($("fDunia"), C.T_DUNIA, 2.6, 0.6); drift($("fDunia"), C.T_DUNIA + 2.6, C.T_JALAN - 1.2 - (C.T_DUNIA + 2.6), 0.08);
      trackIn($("fLangit"), C.T_LANGIT, 2.6, 0.6); drift($("fLangit"), C.T_LANGIT + 2.6, C.T_JALAN - 1.2 - (C.T_LANGIT + 2.6), 0.06);
      trackOut($("fDunia"), C.T_JALAN - 1.2, 1.2, 0.4); trackOut($("fLangit"), C.T_JALAN - 1.1, 1.1, 0.4);
      // light returns: the way home is still there
      tl.to("#dim", { opacity: 0.35, duration: 5, ease: "power1.inOut" }, C.T_JALAN - 0.4);
      tl.to("#mosque", { opacity: 1, duration: 5, ease: "power1.inOut" }, C.T_JALAN - 0.4);
      tl.to("#sun", { opacity: 1, duration: 5 }, C.T_JALAN + 3.2);
      trackIn($("fJalan"), C.T_JALAN, 3, 0.6); drift($("fJalan"), C.T_JALAN + 3, C.T_END - 1.4 - (C.T_JALAN + 3), 0.06);
      trackIn($("fAku"), C.T_AKU, 3, 0.5); drift($("fAku"), C.T_AKU + 3, C.T_END - 1.2 - (C.T_AKU + 3), 0.04);
      trackOut($("fJalan"), C.T_END - 1.4, 1.4, 0.35); trackOut($("fAku"), C.T_END - 1.2, 1.2, 0.35);
      // end card
      tl.to("#dim", { opacity: 0.6, duration: 2 }, C.T_END - 1);
      trackIn($("endT"), C.T_END, 3.2, 0.7); drift($("endT"), C.T_END + 3.2, C.TOTAL - (C.T_END + 3.2), 0.05);
      tl.fromTo("#endRule", { scaleX: 0 }, { scaleX: 1, duration: 2.4, ease: "expo.out" }, C.T_END + 0.8);
      trackIn($("endS"), C.T_END + 1.2, 2.8, 0.8); drift($("endS"), C.T_END + 4, C.TOTAL - (C.T_END + 4), 0.08);
      tl.to("#black", { opacity: 1, duration: 2.2, ease: "power1.in" }, C.TOTAL - 2.3);
