(() => {
  /* ═══════════════════════════════════════════════════════════
     PSYCOM 2026 — script.js
     • Barre de progression scroll
     • Nav qui s'opacifie au scroll
     • Reveal doux (IntersectionObserver, threshold bas)
     • Split-letters lettre par lettre
     • Beats : stat + texte décalé (pas de scroll-lock)
     • Boutons "Continuer" : smooth scroll vers section cible
     • Compteurs animés
     • Parallax blobs très léger
     • Mood / Scénario / Simulateur / Tabs / Compose
     ═══════════════════════════════════════════════════════════ */

  const state = {
    reduceMotion: window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false,
    userReduced:  false,
  };

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* Ease ultra-smooth — spring-like */
  const easeOutExpo   = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
  const easeOutQuart  = t => 1 - Math.pow(1 - t, 4);

  /* ── Smooth scroll programmatique ────────────────────────
     Utilisé par les boutons "Continuer" pour éviter
     la brutalité du scroll-lock.
  ─────────────────────────────────────────────────────────── */
  function smoothScrollTo(targetY, duration = 1100, cb) {
    if (state.reduceMotion || state.userReduced) {
      window.scrollTo(0, targetY);
      cb?.();
      return;
    }
    const startY = window.scrollY;
    const diff   = targetY - startY;
    const t0     = performance.now();

    function step(now) {
      const p     = clamp((now - t0) / duration, 0, 1);
      const eased = easeOutExpo(p);
      window.scrollTo(0, startY + diff * eased);
      if (p < 1) requestAnimationFrame(step);
      else cb?.();
    }
    requestAnimationFrame(step);
  }

  function scrollToEl(el, offset = 0, duration) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const y    = window.scrollY + rect.top + offset;
    smoothScrollTo(y, duration);
  }

  /* ── Barre de progression ─────────────────────────────── */
  function initScrollBar() {
    const bar = $("#scroll-bar");
    if (!bar) return;
    window.addEventListener("scroll", () => {
      const total   = document.documentElement.scrollHeight - window.innerHeight;
      const percent = total > 0 ? clamp(window.scrollY / total * 100, 0, 100) : 0;
      bar.style.width = `${percent}%`;
    }, { passive: true });
  }

  /* ── Nav qui s'opacifie au scroll ────────────────────── */
  function initNav() {
    const nav = $(".site-nav");
    if (!nav) return;
    const threshold = 60;
    const onScroll  = () => nav.classList.toggle("scrolled", window.scrollY > threshold);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ── Scroll reveal doux ───────────────────────────────── */
  function initReveal() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach(el => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
        } else {
          e.target.classList.remove("is-in");
        }
      }
    }, { threshold: 0.07, rootMargin: "0px 0px -3% 0px" });
    els.forEach(el => io.observe(el));
  }

  /* ── Split letters ────────────────────────────────────── */
  function initSplitLetters() {
    const targets = $$('[data-split="letters"]');
    if (!targets.length) return;

    const SR = "sr-only";
    if (!$("style[data-sr]")) {
      const st = document.createElement("style");
      st.dataset.sr = "1";
      st.textContent = `.${SR}{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}`;
      document.head.appendChild(st);
    }

    function splitEl(el) {
      if (el.dataset.splitDone) return;
      el.dataset.splitDone = "1";

      const fullText = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      if (fullText) {
        const sr = document.createElement("span");
        sr.className = SR;
        sr.textContent = fullText;
        el.insertBefore(sr, el.firstChild);
      }

      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: n => {
          if (n.parentElement?.classList?.contains(SR)) return NodeFilter.FILTER_REJECT;
          if (!n.nodeValue?.trim()) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);

      let idx = 0;
      for (const tn of nodes) {
        const text = tn.nodeValue ?? "";
        const wrap = document.createElement("span");
        wrap.className = "split";
        wrap.setAttribute("aria-hidden", "true");

        // Découper d'abord par mot pour éviter les césures au milieu d'un mot
        const words = text.split(" ");
        for (let w = 0; w < words.length; w++) {
          const word = words[w];
          if (!word && w > 0) continue;

          if (word) {
            const wordSpan = document.createElement("span");
            wordSpan.className = "word";
            // Les styles de .word sont aussi assurés en CSS, mais on peut les sécuriser ici
            wordSpan.style.display = "inline-block";
            wordSpan.style.whiteSpace = "nowrap";

            for (const ch of word) {
              const s = document.createElement("span");
              s.className = "ch";
              s.textContent = ch;
              s.style.setProperty("--i", String(idx++));
              wordSpan.appendChild(s);
            }
            wrap.appendChild(wordSpan);
          }

          // Ajouter l'espace entre les mots
          if (w < words.length - 1) {
            const s = document.createElement("span");
            s.className = "ch space";
            s.textContent = " ";
            s.style.setProperty("--i", String(idx++));
            wrap.appendChild(s);
          }
        }
        tn.parentNode.insertBefore(wrap, tn);
        tn.parentNode.removeChild(tn);
      }
    }

    targets.forEach(splitEl);
  }

  /* ── Beats : stat apparaît, texte décalé ─────────────── */
  function initBeatChapters() {
    const beats = $$("[data-beat]");
    if (!beats.length) return;

    function animateCount(root) {
      const el = $("[data-count]", root);
      if (!el || el.dataset.countDone) return;
      el.dataset.countDone = "1";

      const target = Number(el.dataset.count  || "0");
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      const dur    = 1300;
      const t0     = performance.now();

      const tick = now => {
        const p = clamp((now - t0) / dur, 0, 1);
        el.textContent = `${prefix}${Math.round(target * easeOutQuart(p))}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    if (!("IntersectionObserver" in window)) {
      beats.forEach(b => { b.classList.add("is-active"); animateCount(b); });
      return;
    }

    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-active");
          animateCount(e.target);
        } else {
          e.target.classList.remove("is-active");
          const countEl = e.target.querySelector("[data-count]");
          if (countEl) {
            countEl.removeAttribute("data-count-done");
            countEl.textContent = countEl.dataset.prefix || "0";
          }
        }
      }
    /* Threshold plus bas = se déclenche AVANT que le beat soit
       pleinement visible, l'animation a le temps de s'étaler */
    }, { threshold: 0.14, rootMargin: "0px 0px -8% 0px" });

    beats.forEach(b => io.observe(b));
  }

  /* ── Boutons "Continuer" ──────────────────────────────── */
  function initContinue() {
    $$("[data-continue]").forEach(btn => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.continue;
        const target   = targetId ? document.getElementById(targetId) : null;
        if (!target) return;

        /* On scrolle jusqu'à l'élément avec un léger offset négatif
           (10px au-dessus) pour que le haut de la section soit visible */
        const navH   = $(".site-nav")?.offsetHeight ?? 0;
        const rect   = target.getBoundingClientRect();
        const destY  = window.scrollY + rect.top - navH - 10;

        /* Durée adaptée à la distance : plus c'est loin, plus c'est long
           mais on plafonne à 1800ms pour rester fluide */
        const dist   = Math.abs(destY - window.scrollY);
        const dur    = clamp(dist * 0.6, 700, 1800);

        smoothScrollTo(destY, dur);
      });
    });
  }

  /* ── Parallax blobs (ultra-léger, rAF) ───────────────── */
  function initParallax() {
    const layers = $$("[data-parallax-layer]");
    if (!layers.length) return;

    let mx = 0, my = 0, raf = 0;

    window.addEventListener("pointermove", e => {
      const cx = window.innerWidth  / 2;
      const cy = window.innerHeight / 2;
      mx = (e.clientX - cx) / cx;
      my = (e.clientY - cy) / cy;
    }, { passive: true });

    window.addEventListener("scroll", () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (state.reduceMotion || state.userReduced) return;
        const y = window.scrollY;
        for (const el of layers) {
          const s  = Number(el.dataset.speed || ".12");
          const px = mx * 18 * s;
          const py = -y * s + my * 12 * s;
          el.style.transform = `translate3d(${px.toFixed(2)}px,${py.toFixed(2)}px,0)`;
        }
      });
    }, { passive: true });
  }

  /* ── Mood micro-copy ──────────────────────────────────── */
  function initMood() {
    const out = $("[data-mood-out]");
    if (!out) return;
    const map = {
      submerge:   "Tu n'as pas à « tenir » seul·e. On peut commencer par réduire la pression, puis repérer une aide accessible près de toi.",
      rumine:     "Tourner en rond, c'est souvent un cerveau en surcharge. On va t'aider à nommer ce qui pèse, sans te coller une étiquette.",
      comprendre: "Comprendre, c'est déjà reprendre un peu de contrôle. On peut explorer des repères simples et des options d'aide gratuites.",
    };
    $$("[data-mood]").forEach(btn => {
      btn.addEventListener("click", () => {
        $$("[data-mood]").forEach(b => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        fadeIn(out, map[btn.dataset.mood] ?? "");
      });
    });
  }

  /* ── Scénario micro-copy ──────────────────────────────── */
  function initScenario() {
    const out = $("[data-scenario-out]");
    if (!out) return;
    const map = {
      serre: "Ça ressemble à une anxiété anticipatoire — le stress monte avant même de commencer. On peut travailler des « premiers gestes » pour la calmer.",
      bruit: "Un bruit mental continu peut venir d'une charge mentale élevée. On peut découper en micro-étapes sans te demander d'être parfait·e.",
      vide:  "Le vide / décrochage peut signaler un épuisement ou une baisse d'élan. Ce n'est pas de la paresse. Des solutions existent, et tu n'as pas à tout porter.",
    };
    $$("[data-scenario]").forEach(btn => {
      btn.addEventListener("click", () => {
        $$("[data-scenario]").forEach(b => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        fadeIn(out, map[btn.dataset.scenario] ?? "");
      });
    });
  }

  /* Fade texte doux */
  function fadeIn(el, text) {
    el.style.transition = "opacity .32s cubic-bezier(.16,1,.3,1)";
    el.style.opacity    = "0";
    setTimeout(() => {
      el.textContent  = text;
      el.style.opacity = "1";
    }, 260);
  }

  /* ── Simulateur rendez-vous ───────────────────────────── */
  function initSimulator() {
    const log     = $("[data-sim-log]");
    if (!log) return;
    const startBtn = $("[data-sim='start']");
    const nextBtn  = $("[data-sim='next']");
    const resetBtn = $("[data-sim='reset']");

    const script = [
      { who: "pro", text: "Salut. Merci d'être là. Tu peux prendre ton temps. Qu'est-ce qui t'amène aujourd'hui ?" },
      { who: "you", text: "Je ne sais pas trop par où commencer… mais ça ne va pas." },
      { who: "pro", text: "C'est déjà un bon point de départ. Depuis quand tu te sens comme ça ?" },
      { who: "you", text: "Depuis quelques semaines. J'ai l'impression d'être sous l'eau." },
      { who: "pro", text: "Quand ça monte, tu le ressens comment — pensées, corps, sommeil, énergie ?" },
      { who: "you", text: "Je dors mal, je rumine, et je n'arrive plus à me concentrer." },
      { who: "pro", text: "Merci. On va avancer doucement. On peut aussi parler de ce qui t'aide un peu, même si c'est petit." },
      { who: "you", text: "Parfois marcher, ou parler par messages, ça m'aide." },
      { who: "pro", text: "Très bien. On va construire un plan réaliste. On regardera ensemble les options d'aide adaptées." },
    ];

    let idx = 0;

    function makeBubble(who, text) {
      const el      = document.createElement("div");
      el.className  = `bubble bubble--${who}`;
      el.textContent = text;
      el.style.cssText = "opacity:0; transform:translateY(10px); transition: opacity .5s cubic-bezier(.16,1,.3,1), transform .6s cubic-bezier(.16,1,.3,1);";
      return el;
    }

    function reset() {
      idx = 0; log.innerHTML = "";
      if (nextBtn) nextBtn.disabled = true;
    }

    function pushNext() {
      if (idx >= script.length) { if (nextBtn) nextBtn.disabled = true; return; }
      const { who, text } = script[idx++];
      const el = makeBubble(who, text);
      log.appendChild(el);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        el.style.opacity   = "1";
        el.style.transform = "translateY(0)";
      }));
      log.scrollTop = log.scrollHeight;
      if (nextBtn) nextBtn.disabled = idx >= script.length;
    }

    startBtn?.addEventListener("click", () => {
      if (log.childElementCount === 0) { pushNext(); pushNext(); }
      if (nextBtn) nextBtn.disabled = false;
    });
    nextBtn?.addEventListener("click", pushNext);
    resetBtn?.addEventListener("click", reset);
  }

  /* ── Tabs ─────────────────────────────────────────────── */
  function initTabs() {
    const tabs  = $$("[data-tab]");
    const panes = $$("[data-pane]");
    if (!tabs.length || !panes.length) return;

    function select(key) {
      tabs.forEach(t => {
        const on = t.dataset.tab === key;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      panes.forEach(p => {
        const on = p.dataset.pane === key;
        p.classList.toggle("is-active", on);
        p.hidden = !on;
      });
    }
    tabs.forEach(t => t.addEventListener("click", () => select(t.dataset.tab)));
  }

  /* ── Compose (copier / e-mail) ────────────────────────── */
  async function initCompose() {
    const ta    = $("#msg");
    const copy  = $("[data-copy]");
    const email = $("[data-email]");
    if (!ta) return;

    copy?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(ta.value.trim()); }
      catch { ta.select(); document.execCommand("copy"); }
      const prev = copy.textContent;
      copy.textContent = "✓ Copié";
      copy.style.opacity = ".7";
      setTimeout(() => { copy.textContent = prev; copy.style.opacity = ""; }, 1800);
    });

    email?.addEventListener("click", () => {
      const body = encodeURIComponent(ta.value.trim());
      const subj = encodeURIComponent("Premier contact — demande d'information");
      window.location.href = `mailto:?subject=${subj}&body=${body}`;
    });
  }

  /* ── Reduce motion toggle ─────────────────────────────── */
  function initReduceMotion() {
    const btn = $("[data-reduce-motion]");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const next = document.documentElement.dataset.reduceMotion !== "1";
      state.userReduced = next;
      document.documentElement.dataset.reduceMotion = next ? "1" : "0";
      btn.textContent = next ? "Réactiver les animations" : "Réduire les animations";
    });
  }

  /* ── Init ─────────────────────────────────────────────── */
  function init() {
    initScrollBar();
    initNav();
    initSplitLetters();
    initReveal();
    initParallax();
    initBeatChapters();
    initContinue();
    initMood();
    initScenario();
    initSimulator();
    initTabs();
    initCompose();
    initReduceMotion();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
