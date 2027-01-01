/* الشاشات: التقدّم، الإعدادات، البداية */
(function () {
  const Atk = window.Atk, U = Atk.UI, el = U.el, t = function () { return window.I18N.t.apply(null, arguments); };
  const V = (Atk.Views = Atk.Views || {});

  /* ---------- التقدّم ---------- */
  V.progress = function () {
    const App = Atk.App, pack = App.pack(), key = App.key();
    const p = Atk.Store.pair(key);
    const cards = p.srs || {};
    const ids = pack.vocab.map(function (v) { return v.id; });
    const learned = ids.filter(function (id) { return cards[id] && cards[id].reps > 0; }).length;
    const mastered = ids.filter(function (id) { return cards[id] && Atk.Srs.state(cards[id]) >= 2; }).length;
    const storiesDone = Object.keys(p.stories || {}).filter(function (k) { return p.stories[k].done; }).length
      + Object.keys(p.novels || {}).filter(function (k) { return p.novels[k].done; }).length;
    const shadowed = Object.keys(p.shadow || {}).reduce(function (n, k) { return n + (p.shadow[k] || 0); }, 0);
    const days = Atk.Store.last14(key);
    const max = Math.max.apply(null, days.map(function (d) { return d.xp; }).concat([10]));

    const chart = el("div", { class: "chart", role: "img", "aria-label": t("progress.last14") }, days.map(function (d) {
      const pct = d.xp ? Math.max(6, Math.round((d.xp / max) * 100)) : 0;
      return el("div", { class: "bar", title: d.key + " · " + d.xp }, [
        el("i", { style: "height:" + pct + "%" })
      ]);
    }));
    const labels = el("div", { class: "chart-x" }, days.map(function (d, i) {
      return el("span", { text: i % 3 === 0 ? String(d.date.getDate()) : "" });
    }));

    const levelRows = Atk.levelOrder.map(function (lv) {
      const st = pack.stories.filter(function (s) { return s.level === lv; });
      if (!st.length) return null;
      const done = st.filter(function (s) { return p.stories[s.id] && p.stories[s.id].done; }).length;
      return el("div", { class: "kv" }, [
        el("span", { class: "lvl", text: lv }),
        el("span", { class: "k", text: t("common.stories") + ": " + U.fmtN(st.length) }),
        el("span", { class: "v", lang: "en", dir: "ltr", text: U.fmtN(done) + "/" + U.fmtN(st.length) })
      ]);
    }).filter(Boolean);

    return el("div", { class: "screen" }, [
      el("div", { class: "row", style: "margin-bottom:12px" }, [
        el("div", { class: "grow" }, [
          el("h2", { class: "h1s", text: t("progress.title") }),
          el("p", { class: "small muted", text: Atk.langName(App.src()) + " ← " + Atk.langName(App.tgt()) })
        ]),
        null
      ]),
      el("div", { class: "stats" }, [
        el("div", { class: "stat" }, [el("b", { text: U.fmtN(Atk.Store.streak(key)) }), el("span", { text: t("progress.streak") })]),
        el("div", { class: "stat" }, [el("b", { text: U.fmtN(p.xp || 0) }), el("span", { text: t("progress.xp") })]),
        el("div", { class: "stat" }, [el("b", { text: U.fmtN(p.reviews || 0) }), el("span", { text: t("progress.cards") })])
      ]),
      el("div", { class: "card", style: "margin-top:12px" }, [
        el("div", { class: "row" }, [
          el("h3", { style: "font-size:14px;font-weight:700", text: t("progress.last14") }),
          el("span", { class: "small muted", style: "margin-inline-start:auto", text: U.fmtN(p.xp || 0) + " " + t("home.xp") })
        ]),
        chart, labels
      ]),
      el("div", { class: "card", style: "margin-top:12px" }, [
        kv(t("progress.stories"), U.fmtN(storiesDone)),
        kv(t("progress.shadow"), U.fmtN(shadowed)),
        kv(t("progress.learned"), U.fmtN(learned)),
        kv(t("progress.mastered"), U.fmtN(mastered))
      ]),
      levelRows.length ? el("div", { class: "card", style: "margin-top:12px" }, [
        el("h3", { style: "font-size:14px;font-weight:700;margin-bottom:6px", text: t("progress.byLevel") })
      ].concat(levelRows)) : null,
      el("button", {
        class: "btn ghost dangerbtn", style: "margin-top:16px",
        text: t("progress.reset"),
        onclick: function () {
          U.confirm(t("progress.reset"), t("progress.resetAsk", { pair: Atk.langName(App.src()) + " ← " + Atk.langName(App.tgt()) }), t("common.reset"), function () {
            Atk.Store.resetPair(key); U.toast(t("progress.resetDone")); App.render();
          }, true);
        }
      })
    ]);
  };

  function kv(k, v) {
    return el("div", { class: "kv" }, [el("span", { class: "k", text: k }), el("span", { class: "v", text: v })]);
  }

  /* ---------- الإعدادات ---------- */
  V.settings = function () {
    const App = Atk.App, s = Atk.Store.settings(), lang = App.tgt();
    const voices = Atk.Speech.voices().filter(function (v) {
      return Atk.ttsOf(lang).some(function (c) { return (v.lang || "").toLowerCase().indexOf(c.split("-")[0].toLowerCase()) === 0; });
    });
    const installed = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    const swReady = !!(navigator.serviceWorker && navigator.serviceWorker.controller);

    const srcSel = el("select", {
      "aria-label": t("settings.source"),
      onchange: function () { App.setPair(this.value, Atk.pack(this.value, App.tgt()) ? App.tgt() : (Atk.targetsFor(this.value).filter(function (x) { return x.available; })[0] || {}).code); }
    }, Atk.sources.map(function (c) {
      return el("option", { value: c, text: Atk.langName(c), selected: c === App.src() ? true : null });
    }));

    const tgtSel = el("select", {
      "aria-label": t("settings.target"),
      onchange: function () { App.setPair(App.src(), this.value); }
    }, Atk.targetsFor(App.src()).map(function (x) {
      return el("option", {
        value: x.code, selected: x.code === lang ? true : null,
        disabled: !x.available,
        text: Atk.langName(x.code) + (x.available ? "" : " — " + t("onboard.soon"))
      });
    }));

    const rate = el("input", {
      type: "range", min: "0.6", max: "1.2", step: "0.05", value: String(s.rate || 0.9),
      "aria-label": t("settings.rate"),
      oninput: function () { Atk.Store.setSettings({ rate: parseFloat(this.value) }); },
      onchange: function () { Atk.Store.setSettings({ rate: parseFloat(this.value) }); }
    });

    const voiceSel = el("select", {
      "aria-label": t("settings.voice"),
      onchange: function () { Atk.Store.setSettings({ voice: this.value }); }
    }, [el("option", { value: "", text: t("settings.voiceAuto"), selected: !s.voice ? true : null })].concat(
      voices.map(function (v) { return el("option", { value: v.name, text: v.name + " · " + v.lang, selected: s.voice === v.name ? true : null }); })
    ));

    const themeSwitch = el("button", {
      class: "switch", role: "switch", "aria-checked": (s.theme || "dark") === "light" ? "true" : "false",
      "aria-label": t("settings.theme"),
      onclick: function () {
        const next = (Atk.Store.settings().theme === "light") ? "dark" : "light";
        Atk.Store.setSettings({ theme: next });
        App.applyLocale();
        App.render();
      }
    });

    const uiSwitch = el("button", {
      class: "switch", role: "switch", "aria-checked": (s.ui || "ar") === "en" ? "true" : "false",
      "aria-label": t("settings.ui"),
      onclick: function () {
        const next = (Atk.Store.settings().ui === "en") ? "ar" : "en";
        Atk.Store.setSettings({ ui: next });
        App.applyLocale();
        App.render();
      }
    });

    return el("div", { class: "screen" }, [
      el("div", { class: "row", style: "margin-bottom:12px" }, [
        el("div", { class: "grow" }, [el("h2", { style: "font-size:20px", text: t("settings.title") })])
      ]),
      el("div", { class: "card" }, [
        el("h3", { style: "font-size:13px;color:var(--muted);margin-bottom:4px", text: t("settings.languages") }),
        el("div", { class: "field" }, [el("label", { text: t("settings.source") }), srcSel]),
        el("div", { class: "field" }, [el("label", { text: t("settings.target") }), tgtSel]),
        el("div", { class: "field rel" }, [
          el("div", null, [el("label", { text: t("settings.ui") }), el("div", { class: "desc", text: "العربية / English" })]),
          uiSwitch
        ]),
        el("div", { class: "field rel" }, [
          el("div", null, [
            el("label", { text: t("settings.theme") }),
            el("div", { class: "desc", text: Atk.Store.settings().theme === "light" ? t("theme.lightDesc") : t("theme.darkDesc") })
          ]),
          themeSwitch
        ])
      ]),
      el("div", { class: "card", style: "margin-top:12px" }, [
        el("h3", { style: "font-size:13px;color:var(--muted);margin-bottom:4px", text: t("settings.speech") }),
        el("div", { class: "field" }, [el("label", { text: t("settings.rate") }), rate]),
        el("div", { class: "field" }, [el("label", { text: t("settings.voice") }), voiceSel]),
        el("div", { class: "field" }, [
          el("div", null, [
            el("label", { text: t("settings.testVoice") }),
            el("div", { class: "desc", text: voices.length ? voices[0].name : t("settings.voiceMissing") })
          ]),
          el("button", { class: "iconbtn", "aria-label": t("settings.testVoice"), onclick: function () {
            const sample = App.pack().stories[0] ? App.pack().stories[0].sentences[0].t : "Hello";
            Atk.Speech.speak(sample, Atk.ttsOf(App.tgt()), App.rate(), App.voice()).then(function (r) {
              U.toast(r && r.ok ? t("voice.ok") : t("voice.none"));
            });
          } }, [U.icon("volume")])
        ]),
        (Atk.Speech.engine === "native" && Atk.Speech.canOpenTtsSettings && !voices.length) ? el("div", { style: "margin-top:8px" }, [
          el("div", { class: "tiny muted", style: "line-height:1.7", text: t("shadow.noSpeechNative") }),
          el("button", { class: "btn ghost", style: "margin-top:8px", text: t("shadow.getVoice"),
            onclick: function () { Atk.Speech.openTtsSettings(); } })
        ]) : null
      ]),
      el("div", { class: "card", style: "margin-top:12px" }, [
        el("h3", { style: "font-size:13px;color:var(--muted);margin-bottom:6px", text: t("settings.install") }),
        installed ? el("div", { class: "note", text: t("settings.installed") }) : el("div", null, [
          el("div", { class: "tiny muted", style: "line-height:1.7", text: t("settings.installAndroid") }),
          el("div", { class: "tiny muted", style: "line-height:1.7;margin-top:6px", text: t("settings.installIos") }),
          App.installPrompt ? el("button", { class: "btn", style: "margin-top:10px", text: t("settings.installBtn"), onclick: function () { App.install(); } }) : null,
          el("a", { class: "btn ghost", href: "atkallem.apk", download: "atkallem.apk",
            style: "margin-top:10px;display:inline-flex;align-items:center;gap:8px;text-decoration:none",
            text: t("settings.apk") }),
          el("div", { class: "tiny muted", style: "line-height:1.7;margin-top:6px", text: t("settings.apkDesc") })
        ]),
        el("div", { class: "field", style: "margin-top:6px" }, [
          el("div", null, [
            el("label", { text: t("settings.offline") }),
            el("div", { class: "desc", text: swReady ? t("settings.offlineOn") : t("settings.offlineOff") })
          ]),
          el("span", { class: "chip", style: swReady ? "background:#e3f1e7;color:#0f5132" : "", text: swReady ? "✓" : "…" })
        ])
      ]),
      el("div", { class: "card", style: "margin-top:12px" }, [
        el("h3", { style: "font-size:13px;color:var(--muted);margin-bottom:6px", text: t("settings.privacy") }),
        el("div", { class: "note", text: t("settings.privacyText") })
      ]),
      el("div", { class: "card", style: "margin-top:12px" }, [
        el("h3", { style: "font-size:13px;color:var(--muted);margin-bottom:6px", text: t("settings.content") }),
        el("div", { class: "tiny muted", style: "line-height:1.7", text: t("settings.contentText") }),
        el("div", { class: "kv", style: "margin-top:6px" }, [el("span", { class: "k", text: t("settings.version") }), el("span", { class: "v", text: Atk.VERSION })])
      ]),
      el("button", {
        class: "btn ghost dangerbtn", style: "margin-top:16px", text: t("settings.resetAll"),
        onclick: function () {
          U.confirm(t("settings.resetAll"), t("settings.resetAllAsk"), t("common.reset"), function () {
            Atk.Store.resetAll(); location.hash = "#/onboarding"; location.reload();
          }, true);
        }
      })
    ]);
  };

  /* ---------- البداية ---------- */
  V.onboarding = function () {
    const App = Atk.App;
    let src = Atk.Store.settings().source || "ar";
    let tgt = Atk.Store.settings().target;
    const wrap = el("div", { class: "screen" });

    function paint() {
      U.clear(wrap);
      const targets = Atk.targetsFor(src);
      const available = Atk.pairs().length;
      wrap.appendChild(el("div", { style: "text-align:center;padding:18px 0 6px" }, [
        el("div", { class: "brand", style: "justify-content:center;margin-bottom:10px" }, [
          el("span", { class: "mark", style: "width:54px;height:54px;border-radius:18px" }, [U.mark()])
        ]),
        el("h1", { style: "font-size:23px;font-weight:700", text: t("onboard.title") }),
        el("p", { class: "small muted", style: "margin-top:6px;max-width:34ch;margin-inline:auto;line-height:1.6", text: t("onboard.lead") })
      ]));

      wrap.appendChild(el("div", { class: "section-h" }, [el("h2", { text: "1 · " + t("onboard.step1") })]));
      wrap.appendChild(el("div", null, Atk.sources.map(function (c) {
        return el("button", {
          class: "pick", "aria-pressed": src === c ? "true" : "false",
          onclick: function () {
            src = c;
            if (!Atk.pack(src, tgt)) tgt = (Atk.targetsFor(src).filter(function (x) { return x.available; })[0] || {}).code || null;
            paint();
          }
        }, [
          el("span", { class: "flag", text: Atk.langs[c].badge }),
          el("span", { class: "nm" }, [el("b", { text: Atk.langName(c) }), el("span", { text: c === "ar" ? "Arabic" : "English" })]),
          el("span", { class: "tick" }, [U.icon("check")])
        ]);
      })));

      wrap.appendChild(el("div", { class: "section-h" }, [el("h2", { text: "2 · " + t("onboard.step2") })]));
      wrap.appendChild(el("div", null, targets.map(function (x) {
        return el("button", {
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
        ]);
      })));

      wrap.appendChild(el("p", { class: "tiny muted center", style: "margin:12px 0", text: t("onboard.note", { n: U.fmtN(available) }) }));
      const start = el("button", {
        class: "btn gold", text: t("onboard.start"), disabled: !tgt,
        onclick: function () {
          Atk.Store.setSettings({ source: src, target: tgt, onboarded: true, ui: src === "ar" ? "ar" : "en" });
          App.applyLocale();
          location.hash = "#/home";
          App.render();
        }
      });
      wrap.appendChild(start);
    }
    paint();
    return wrap;
  };
})();
