/* ============================================================
   EXPENSIO marketing site — interactions
   ============================================================ */
(function () {
  "use strict";

  /* ---------- Nav scrolled state ---------- */
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile menu toggle ---------- */
  const navToggle = nav && nav.querySelector(".nav__toggle");
  if (navToggle) {
    const close = () => { nav.classList.remove("open"); navToggle.setAttribute("aria-expanded", "false"); };
    navToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = nav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll(".nav__links a").forEach((a) => a.addEventListener("click", close));
    document.addEventListener("click", (e) => { if (nav.classList.contains("open") && !nav.contains(e.target)) close(); });
    window.addEventListener("resize", () => { if (window.innerWidth > 980) close(); });
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- Parallax floating elements ---------- */
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
  let ticking = false;
  function applyParallax() {
    const vh = window.innerHeight;
    parallaxEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const delta = center - vh / 2;
      const speed = parseFloat(el.getAttribute("data-parallax")) || 0;
      el.style.transform = `translate3d(0, ${(-delta * speed).toFixed(1)}px, 0)`;
    });
    ticking = false;
  }
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(applyParallax);
          ticking = true;
        }
      },
      { passive: true }
    );
    applyParallax();
  }

  /* ---------- Animated counters ---------- */
  const fmt = (n, dec) =>
    n.toLocaleString("en-IN", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });
  const countIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const to = parseFloat(el.dataset.to);
        const dec = parseInt(el.dataset.decimals || "0", 10);
        const pre = el.dataset.prefix || "";
        const suf = el.dataset.suffix || "";
        const dur = 1700;
        let start = 0;
        const t0 = performance.now();
        const step = (now) => {
          const p = Math.min((now - t0) / dur, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = to * eased;
          let shown =
            to >= 1000 && dec === 0
              ? Math.round(val).toLocaleString("en-IN")
              : fmt(val, dec);
          el.textContent = pre + shown + suf;
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = pre + (dec ? fmt(to, dec) : to.toLocaleString("en-IN")) + suf;
        };
        requestAnimationFrame(step);
        countIO.unobserve(el);
      });
    },
    { threshold: 0.5 }
  );
  document.querySelectorAll(".count").forEach((el) => countIO.observe(el));

  /* ---------- Showcase: 3D coverflow ---------- */
  const cover = document.querySelector(".cover");
  if (cover) {
    const slides = Array.from(cover.querySelectorAll(".cslide"));
    const n = slides.length;
    const capEl = document.getElementById("coverCap");
    const dotsWrap = document.querySelector(".cover__dots");
    let idx = 0, timer;

    slides.forEach((_, i) => {
      const b = document.createElement("button");
      b.setAttribute("aria-label", "Go to screen " + (i + 1));
      b.addEventListener("click", () => go(i, true));
      dotsWrap.appendChild(b);
    });
    const dots = Array.from(dotsWrap.children);

    function layout() {
      const w = window.innerWidth;
      const unit = w < 600 ? 122 : w < 980 ? 150 : 172;
      slides.forEach((s, i) => {
        let off = i - idx;
        if (off > n / 2) off -= n;
        if (off < -n / 2) off += n;
        const abs = Math.abs(off);
        if (abs > 2) {
          s.style.opacity = "0";
          s.style.transform = `translate(calc(-50% + ${(off > 0 ? 1 : -1) * 620}px), -50%) scale(.45)`;
          s.style.zIndex = "0";
          s.style.pointerEvents = "none";
          s.classList.remove("is-active");
          return;
        }
        const tx = off * unit;
        const tz = -abs * 135;
        const rot = -off * 27;
        const sc = 1 - abs * 0.16;
        s.style.transform = `translate(calc(-50% + ${tx}px), -50%) translateZ(${tz}px) rotateY(${rot}deg) scale(${sc})`;
        s.style.opacity = abs === 2 ? ".42" : "1";
        s.style.zIndex = String(10 - abs);
        s.style.pointerEvents = "auto";
        s.classList.toggle("is-active", off === 0);
      });
      if (capEl) {
        const txt = slides[idx].getAttribute("data-cap");
        if (capEl.innerHTML !== txt) {
          capEl.innerHTML = txt;
          capEl.classList.remove("swap");
          void capEl.offsetWidth;
          capEl.classList.add("swap");
        }
      }
      dots.forEach((d, i) => d.classList.toggle("on", i === idx));
    }
    function go(i, user) { idx = ((i % n) + n) % n; layout(); if (user) restart(); }
    function next() { go(idx + 1); }
    function restart() { clearInterval(timer); timer = setInterval(next, 3900); }

    cover.querySelector(".cover__nav--next").addEventListener("click", () => go(idx + 1, true));
    cover.querySelector(".cover__nav--prev").addEventListener("click", () => go(idx - 1, true));

    // click a side phone to bring it forward (ignore if it was a drag)
    let down = false, x0 = 0, moved = false;
    cover.addEventListener("pointerdown", (e) => { down = true; moved = false; x0 = e.clientX; });
    window.addEventListener("pointermove", (e) => { if (down && Math.abs(e.clientX - x0) > 8) moved = true; });
    window.addEventListener("pointerup", (e) => {
      if (!down) return;
      down = false;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 45) go(idx + (dx < 0 ? 1 : -1), true);
    });
    slides.forEach((s, i) => s.addEventListener("click", () => { if (!moved && i !== idx) go(i, true); }));

    // pause autoplay on hover
    cover.addEventListener("mouseenter", () => clearInterval(timer));
    cover.addEventListener("mouseleave", restart);
    window.addEventListener("resize", layout);

    layout();
    restart();
  }

  /* ---------- Architecture: Local / Cloud toggle ---------- */
  const arch = document.querySelector(".arch");
  if (arch) {
    const tabs = arch.querySelectorAll(".arch__tab");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const mode = tab.dataset.mode;
        arch.classList.toggle("is-cloud", mode === "cloud");
        tabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
        // restart the terminal log line-by-line reveal
        arch.querySelectorAll(".terminal__body p").forEach((p) => {
          p.style.animation = "none";
          void p.offsetWidth; // reflow
          p.style.animation = "";
        });
      });
    });
  }

  /* ---------- Feature, roadmap & testimonial cards: cursor-following spotlight ---------- */
  document.querySelectorAll(".fcard, .rcard, .tcard").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
      card.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
    });
  });

  /* ---------- Custom animated cursor ---------- */
  const fine = window.matchMedia("(pointer:fine)").matches;
  const noMotion = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  if (fine && !noMotion) {
    const core = document.createElement("div");
    const ret = document.createElement("div");
    core.className = "cur-core";
    ret.className = "cur-reticle";
    ret.innerHTML = '<span class="cur-ring"></span>';
    document.body.append(core, ret);
    document.documentElement.classList.add("cc-on");

    // center dot tracks exactly; reticle frame trails smoothly
    let tx = window.innerWidth / 2, ty = window.innerHeight / 2, rx = tx, ry = ty;
    window.addEventListener("mousemove", (e) => {
      tx = e.clientX; ty = e.clientY;
      core.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
    });
    (function raf() {
      rx += (tx - rx) * 0.22;
      ry += (ty - ry) * 0.22;
      ret.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(raf);
    })();

    const hoverSel = "a,button,summary,.cslide,.fcard,.rcard,.tcard,.acc__item,.arch__tab,.cover__nav,.stat,.fab,.brand,.pill";
    const setHover = (on) => { ret.classList.toggle("is-hover", on); core.classList.toggle("is-hover", on); };
    document.addEventListener("mouseover", (e) => { if (e.target.closest && e.target.closest(hoverSel)) setHover(true); });
    document.addEventListener("mouseout", (e) => {
      const to = e.relatedTarget;
      if (e.target.closest && e.target.closest(hoverSel) && !(to && to.closest && to.closest(hoverSel))) setHover(false);
    });
    window.addEventListener("mousedown", () => ret.classList.add("is-down"));
    window.addEventListener("mouseup", () => ret.classList.remove("is-down"));
    document.addEventListener("mouseleave", () => { core.style.opacity = "0"; ret.style.opacity = "0"; });
    document.addEventListener("mouseenter", () => { core.style.opacity = ""; ret.style.opacity = ""; });
  }

  /* ---------- App Store link: Mac App Store on a Mac, iOS App Store elsewhere ---------- */
  // Every App Store button defaults (in the HTML) to the iPhone listing. On a Mac send people to
  // the Mac App Store listing instead. iPadOS also reports "Macintosh", so a touch screen counts
  // as iPad, not Mac.
  const MAC_APP_STORE_URL = "https://apps.apple.com/in/app/expensio-expense-tracker/id6816817004";
  const isMac = /Macintosh|Mac OS X/i.test(navigator.userAgent) &&
    !(navigator.maxTouchPoints > 1) && !/iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMac) {
    document.querySelectorAll("[data-app-store]").forEach((a) => { a.href = MAC_APP_STORE_URL; });
  }

  /* ---------- Cookie consent ---------- */
  const loadAnalytics = () => {
    if (document.getElementById("cf-web-analytics")) return;
    const s = document.createElement("script");
    s.id = "cf-web-analytics";
    s.type = "module";
    s.src = "https://static.cloudflareinsights.com/beacon.min.js";
    s.setAttribute("data-cf-beacon", '{"token": "4a114b9e80224926a1dfb2b569e7b911"}');
    document.body.appendChild(s);
  };

  let existingConsent = null;
  try { existingConsent = localStorage.getItem("expensio_cookie_consent"); } catch (e) {}
  if (existingConsent === "accepted") loadAnalytics();

  const cookiebar = document.getElementById("cookiebar");
  if (cookiebar) {
    try {
      if (!existingConsent) {
        cookiebar.hidden = false;
        requestAnimationFrame(() => cookiebar.classList.add("is-on"));
      }
    } catch (e) { /* localStorage unavailable — leave banner hidden */ }

    const setConsent = (value) => {
      cookiebar.classList.remove("is-on");
      setTimeout(() => { cookiebar.hidden = true; }, 320);
      try { localStorage.setItem("expensio_cookie_consent", value); } catch (e) {}
      if (value === "accepted") loadAnalytics();
    };
    const acceptBtn = document.getElementById("cookieAccept");
    const declineBtn = document.getElementById("cookieDecline");
    if (acceptBtn) acceptBtn.addEventListener("click", () => setConsent("accepted"));
    if (declineBtn) declineBtn.addEventListener("click", () => setConsent("declined"));
  }

  /* ---------- FAQ: single-open accordion ---------- */
  const items = document.querySelectorAll(".acc__item");
  items.forEach((it) => {
    it.addEventListener("toggle", () => {
      if (it.open) items.forEach((o) => { if (o !== it) o.open = false; });
    });
  });
})();
