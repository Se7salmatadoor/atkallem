/* أتكلم — النواة: الحالة، التوجيه، الهيدر والتبويبات */
(function () {
  const Atk = window.Atk, U = Atk.UI, el = U.el, t = function () { return window.I18N.t.apply(null, arguments); };
  Atk.VERSION = "1.0.0";

  const App = (Atk.App = {
    installPrompt: null,
    src: function () { const s = Atk.Store.settings(); return s.source || "ar"; },
    tgt: function () { const s = Atk.Store.settings(); return s.target || "en"; },
    key: function () { return Atk.pairKey(App.src(), App.tgt()); },
    pack: function () { return Atk.pack(App.src(), App.tgt()); },
    rate: function () { return Atk.Store.settings().rate || 0.9; },
    voice: function () { return Atk.Store.settings().voice || ""; },
    addXp: function (n) {
      Atk.Store.addXp(App.key(), n);
      U.toast(t("toast.xp", { n: U.fmtN(n) }));
      if (App.route === "home") App.render();
    },
    go: function (hash) {
      if (location.hash === hash) App.render();
      else location.hash = hash;
    },
    setPair: function (s, tg) {
      if (!s || !tg) return;
      Atk.Store.setSettings({ source: s, target: tg, ui: s === "ar" ? (Atk.Store.settings().ui || "ar") : "en" });
      App.applyLocale();
      U.closeSheet();
      if (!Atk.pack(s, tg)) { App.go("#/onboarding"); return; }
      App.go("#/home");
      App.render();
    },
    applyLocale: function () {
      const ui = Atk.Store.settings().ui || "ar";
      window.I18N.setLang(ui);
      document.documentElement.lang = ui;
      document.documentElement.dir = ui === "ar" ? "rtl" : "ltr";
      const th = Atk.Store.settings().theme || "dark";
      document.documentElement.setAttribute("data-theme", th);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", th === "light" ? "#f7f2e7" : "#0a100e");
      document.title = (ui === "ar" ? "أتكلم — تعلّم اللغات بالسمع" : "Atkallem — learn languages by ear");
    },
    install: function () {
      const p = App.installPrompt;
      if (!p) return;
      p.prompt();
      p.userChoice.then(function () { App.installPrompt = null; App.render(); });
    },
    pickPair: function () {
      let src = App.src(), tgt = App.tgt();
      U.sheet(function (done) {
        const box = el("div");
        function paint() {
          U.clear(box);
          box.appendChild(el("h2", { text: t("settings.languages") }));
          box.appendChild(el("p", { class: "lead", text: t("onboard.lead") }));
          box.appendChild(el("div", { class: "section-h", style: "margin:6px 0 6px" }, [el("h2", { text: t("onboard.step1") })]));
          Atk.sources.forEach(function (c) {
            box.appendChild(el("button", {
              class: "pick", "aria-pressed": src === c ? "true" : "false",
              onclick: function () {
                src = c;
                if (!Atk.pack(src, tgt)) tgt = (Atk.targetsFor(src).filter(function (x) { return x.available; })[0] || {}).code;
                paint();
              }
            }, [
              el("span", { class: "flag", text: Atk.langs[c].badge }),
              el("span", { class: "nm" }, [el("b", { text: Atk.langName(c) })]),
              el("span", { class: "tick" }, [U.icon("check")])
            ]));
          });
          box.appendChild(el("div", { class: "section-h", style: "margin:12px 0 6px" }, [el("h2", { text: t("onboard.step2") })]));
          Atk.targetsFor(src).forEach(function (x) {
            box.appendChild(el("button", {
              class: "pick", "aria-pressed": tgt === x.code ? "true" : "false", disabled: !x.available,
              style: x.available ? "" : "opacity:.55",
              onclick: function () { if (!x.available) return; tgt = x.code; paint(); }
            }, [
              el("span", { class: "flag", text: Atk.langs[x.code].badge }),
              el("span", { class: "nm" }, [
                el("b", { text: Atk.langName(x.code) }),
                el("span", { text: x.available ? Atk.pack(src, x.code).stories.length + " " + t("learn.stories") : t("onboard.soon") })
              ]),
              el("span", { class: "tick" }, [U.icon("check")])
            ]));
          });
          box.appendChild(el("div", { class: "row", style: "gap:9px;margin-top:12px" }, [
            el("button", { class: "btn", text: t("common.continue"), disabled: !tgt, onclick: function () { done(); App.setPair(src, tgt); } }),
            el("button", { class: "btn ghost", text: t("common.cancel"), onclick: done })
          ]));
        }
        paint();
        return box;
      });
    },
    render: render,
    route: null
  });

  /* ---------- التوجيه ---------- */
  function parse() {
    const h = (location.hash || "#/home").replace(/^#\/?/, "");
    const seg = h.split("/").filter(Boolean);
    if (!seg.length) return { name: "home" };
    if (seg[0] === "story") return { name: "reader", params: { kind: "story", id: seg[1] } };
    if (seg[0] === "novel") return { name: "reader", params: { kind: "novel", id: seg[1], chapter: seg[2] || "0" } };
    if (seg[0] === "shadow") {
      if (seg.length === 1) return { name: "shadow" };
      if (seg[1] === "phrases") return { name: "shadowSession", params: { kind: "phrases", index: seg[2] || "0" } };
      if (seg[1] === "story") return { name: "shadowSession", params: { kind: "story", id: seg[2], index: seg[3] || "0" } };
      if (seg[1] === "novel") return { name: "shadowSession", params: { kind: "novel", id: seg[2], chapter: seg[3] || "0", index: seg[4] || "0" } };
      return { name: "shadow" };
    }
    if (["home", "learn", "vocab", "review", "progress", "settings", "onboarding"].indexOf(seg[0]) >= 0) {
      return { name: seg[0] };
    }
    return { name: "home" };
  }

  const TABS = [
    { id: "home", href: "#/home", icon: "home", label: "nav.home" },
    { id: "learn", href: "#/learn", icon: "book", label: "nav.learn" },
    { id: "shadow", href: "#/shadow", icon: "mic", label: "nav.shadow" },
    { id: "vocab", href: "#/vocab", icon: "cards", label: "nav.vocab" },
    { id: "progress", href: "#/progress", icon: "chart", label: "nav.progress" }
  ];

  function renderHeader(r) {
    const bar = document.getElementById("topbar");
    U.clear(bar);
    if (r.name === "onboarding") { bar.hidden = true; return; }
    bar.hidden = false;
    const chip = el("button", {
      class: "pairchip", onclick: App.pickPair, "aria-label": t("settings.languages")
    }, [
      el("b", { text: Atk.langName(App.src()) }),
      el("span", { class: "arrow", text: "→" }),
      el("b", { text: Atk.langName(App.tgt()) })
    ]);
    bar.appendChild(el("div", { class: "topbar-row" }, [
      el("div", { class: "brand" }, [
        el("span", { class: "mark" }, [U.mark()]),
        el("div", { class: "txt" }, [
          el("h1", { text: t("app.name") }),
          el("small", { text: t("app.tagline") })
        ])
      ]),
      el("div", { class: "spacer" }),
      chip,
      el("button", { class: "iconbtn", "aria-label": t("nav.settings"), onclick: function () { App.go("#/settings"); } }, [U.icon("gear")])
    ]));
  }

  function renderTabs(r) {
    const bar = document.getElementById("tabbar");
    U.clear(bar);
    if (r.name === "onboarding") { bar.hidden = true; document.body.style.paddingBottom = "0"; return; }
    bar.hidden = false;
    document.body.style.paddingBottom = "";
    const active = r.name === "reader" ? "learn" : r.name === "shadowSession" ? "shadow" : r.name;
    TABS.forEach(function (tab) {
      const a = el("a", { href: tab.href, "aria-current": active === tab.id ? "page" : null }, [
        U.icon(tab.icon),
        el("span", { text: t(tab.label) })
      ]);
      bar.appendChild(a);
    });
  }

  function render() {
    const r = parse();
    App.route = r.name;
    const s = Atk.Store.settings();
    if (!s.onboarded && r.name !== "onboarding") {
      location.replace("#/onboarding");
      return;
    }
    if (r.name !== "onboarding" && !App.pack()) {
      location.replace("#/onboarding");
      return;
    }
    App.applyLocale();
    renderHeader(r);
    renderTabs(r);
    const view = document.getElementById("view");
    U.clear(view);
    Atk.Speech.cancel();
    let node = null;
    try {
      node = Atk.Views[r.name] ? Atk.Views[r.name](r.params || {}) : null;
    } catch (err) {
      node = el("div", { class: "empty" }, [
        el("div", { class: "ic" }, [U.icon("info")]),
        el("h3", { text: "حصلت مشكلة في الشاشة دي" }),
        el("p", { text: String(err && err.message ? err.message : err) })
      ]);
    }
    if (node) view.appendChild(node);
    window.scrollTo(0, 0);
  }

  /* لما محرك الصوت يبقى جاهز أو قائمة الأصوات تتغيّر، نعيد رسم الشاشات اللي بتعتمد عليه */
  let voiceRerender = null;
  if (Atk.Speech && Atk.Speech.onChange) {
    const voiceRoutes = ["shadow", "shadowSession", "settings", "reader", "story", "novel", "vocab", "review"];
    Atk.Speech.onChange(function () {
      const r = parse();
      if (voiceRoutes.indexOf(r.name) === -1) return;
      if (voiceRerender) clearTimeout(voiceRerender);
      voiceRerender = setTimeout(function () { voiceRerender = null; render(); }, 150);
    });
  }

  /* ---------- التشغيل ---------- */
  window.addEventListener("hashchange", render);
  window.addEventListener("online", function () { U.toast(t("toast.online")); });
  window.addEventListener("offline", function () { U.toast(t("toast.offline")); });
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    App.installPrompt = e;
  });

  function boot() {
    App.applyLocale();
    render();
    const splash = document.getElementById("splash");
    if (splash) {
      setTimeout(function () { splash.classList.add("gone"); }, 420);
      setTimeout(function () { if (splash.parentNode) splash.parentNode.removeChild(splash); }, 900);
    }
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").then(function () { App.render(); }).catch(function () {});
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
