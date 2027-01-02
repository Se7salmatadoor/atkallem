/* الشاشات: الشادوينج، الكلمات، المراجعة */
(function () {
  const Atk = window.Atk, U = Atk.UI, el = U.el, t = function () { return window.I18N.t.apply(null, arguments); };
  const V = (Atk.Views = Atk.Views || {});

  /* ---------- اختيار جلسة شادوينج ---------- */
  V.shadow = function () {
    const App = Atk.App, pack = App.pack();
    const sessions = pack.stories.map(function (s) {
      return { kind: "story", id: s.id, title: s.title, level: s.level, n: s.sentences.length, chapters: 0 };
    });
    pack.novels.forEach(function (nv) {
      nv.chapters.forEach(function (ch, ci) {
        sessions.push({ kind: "novel", id: nv.id, chapter: ci, title: nv.title + " · " + ch.title, level: nv.level, n: ch.sentences.length });
      });
    });
    const phrases = pack.vocab.filter(function (v) { return v.ex; });

    return el("div", { class: "screen" }, [
      el("div", { class: "row", style: "margin-bottom:10px" }, [
        el("div", { class: "grow" }, [
          el("h2", { class: "h1s", text: t("shadow.title") }),
          el("p", { class: "small muted", text: t("shadow.sub") })
        ])
      ]),
      el("div", { class: "section-h" }, [el("h2", { text: t("shadow.phrases") })]),
      el("button", { class: "story", onclick: function () { App.go("#/shadow/phrases/0"); } }, [
        el("span", { class: "cover", text: "A1" }),
        el("div", { class: "meta" }, [
          el("h3", { text: t("shadow.phrases") }),
          el("p", { text: phrases.length + " " + t("common.sentences") })
        ]),
        el("span", { class: "chev" }, [U.icon("chev")])
      ]),
      el("div", { class: "section-h" }, [el("h2", { text: t("learn.stories") })]),
      el("div", { class: "list" }, sessions.map(function (s) {
        return el("button", {
          class: "story",
          onclick: function () {
            App.go(s.kind === "novel"
              ? "#/shadow/novel/" + s.id + "/" + s.chapter + "/0"
              : "#/shadow/story/" + s.id + "/0");
          }
        }, [
          el("span", { class: "cover", text: s.level }),
          el("div", { class: "meta" }, [
            el("h3", { lang: App.tgt(), dir: Atk.dirOf(App.tgt()), text: s.title }),
            el("p", { text: s.n + " " + t("common.sentences") })
          ]),
          el("span", { class: "chev" }, [U.icon("chev")])
        ]);
      })),
      el("div", { class: "honest" }, [U.icon("info"), el("div", { text: t("shadow.note") })])
    ]);
  };

  /* ---------- جلسة الشادوينج ---------- */
  V.shadowSession = function (p) {
    const App = Atk.App, pack = App.pack(), key = App.key(), lang = App.tgt();
    let lines = [], title = "", back = "#/shadow";
    if (p.kind === "phrases") {
      lines = pack.vocab.filter(function (v) { return v.ex; }).map(function (v) { return { t: v.ex, tr: v.exTr }; });
      title = t("shadow.phrases");
      back = "#/shadow";
    } else if (p.kind === "story") {
      const st = pack.stories.filter(function (s) { return s.id === p.id; })[0];
      if (!st) { App.go("#/shadow"); return null; }
      lines = st.sentences; title = st.title; back = "#/story/" + st.id;
    } else {
      const nv = pack.novels.filter(function (n) { return n.id === p.id; })[0];
      if (!nv) { App.go("#/shadow"); return null; }
      const ch = nv.chapters[Math.min(parseInt(p.chapter || "0", 10) || 0, nv.chapters.length - 1)];
      lines = ch.sentences; title = nv.title + " · " + ch.title; back = "#/novel/" + nv.id + "/" + (p.chapter || 0);
    }
    if (!lines.length) {
      return el("div", { class: "screen" }, [
        el("div", { class: "empty" }, [el("div", { class: "ic" }, [U.icon("mic")]), el("h3", { text: t("shadow.empty") })])
      ]);
    }

    let idx = Math.max(0, Math.min(lines.length - 1, parseInt(p.index || "0", 10) || 0));
    let reps = 0;
    let recBlob = null;
    let recTimer = null;
    let busy = false;
    const hasVoiceNow = function () { return !!Atk.Speech.voiceFor(Atk.ttsOf(lang)); };
    const hasVoice = hasVoiceNow();
    const noVoice = function () { return t(Atk.Speech.engine === "native" ? "shadow.noSpeechNative" : "shadow.noSpeech"); };
    const micHelp = el("div", { class: "honest", hidden: Atk.Speech.mic.granted() }, [
      U.icon("info"),
      el("div", null, [
        el("div", { text: t("shadow.micAppDenied") }),
        el("button", { class: "btn ghost", style: "margin-top:10px", text: t("shadow.openSettings"),
          onclick: function () { Atk.Speech.mic.openSettings(); } })
      ])
    ]);
    function showMicHelp() { micHelp.hidden = false; if (!Atk.Speech.mic.granted()) Atk.Speech.mic.request(); }
    const voiceHelp = function () {
      if (hasVoice || Atk.Speech.engine !== "native" || !Atk.Speech.canOpenTtsSettings) return null;
      return el("button", { class: "btn ghost", style: "margin-top:10px", text: t("shadow.getVoice"),
        onclick: function () { Atk.Speech.openTtsSettings(); } });
    };

    const noVoiceText = el("div", { text: noVoice() });
    const noVoiceBox = el("div", { class: "honest", hidden: hasVoice }, [U.icon("info"), el("div", null, [noVoiceText, voiceHelp()])]);
    Atk.Speech.onChange(function () {
      noVoiceBox.hidden = hasVoiceNow();
      noVoiceText.textContent = noVoice();
      micHelp.hidden = Atk.Speech.mic.granted();
    });

    const steps = el("div", { class: "shadowbar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(lines.length) }, [el("i", { style: "width:0%" })]);
    const targetBox = el("div", { class: "target", lang: lang, dir: Atk.dirOf(lang) });
    const trBox = el("div", { class: "translation", lang: App.src(), dir: Atk.dirOf(App.src()) });
    const timerBox = el("div", { class: "timer", hidden: true });
    const actions = el("div", { class: "actions2" });

    const listenBtn = el("button", { class: "btn ghost", onclick: function () { playModel(); } }, [U.icon("volume"), el("span", { text: t("shadow.listen") })]);
    const recBtn = el("button", { class: "big-round", "aria-label": t("shadow.record"), onclick: function () { toggleRec(); } }, [U.icon("mic")]);
    const mineBtn = el("button", { class: "btn ghost", onclick: function () { if (recBlob) Atk.Speech.playBlob(recBlob); } }, [U.icon("play"), el("span", { text: t("shadow.mine") })]);
    const cmpBtn = el("button", { class: "btn", onclick: function () { compare(); } }, [U.icon("refresh"), el("span", { text: t("shadow.compare") })]);
    const nextBtn = el("button", { class: "btn gold", onclick: function () { next(); } }, [U.icon("arrow"), el("span", { text: t("shadow.next") })]);

    function paintSteps() {
      const pct = Math.round((idx / lines.length) * 100);
      steps.firstChild.style.width = pct + "%";
      steps.setAttribute("aria-valuenow", String(idx));
    }

    function paint() {
      const s = lines[idx];
      targetBox.textContent = s.t;
      trBox.textContent = s.tr;
      paintSteps();
      mineBtn.disabled = !recBlob;
      cmpBtn.disabled = !recBlob;
      nextBtn.textContent = "";
      nextBtn.appendChild(U.icon("arrow"));
      nextBtn.appendChild(el("span", { text: idx >= lines.length - 1 ? t("shadow.finish") : t("shadow.next") }));
    }

    function playModel() {
      if (!hasVoiceNow()) { U.toast(noVoice()); return; }
      Atk.Speech.speak(lines[idx].t, Atk.ttsOf(lang), App.rate(), App.voice());
    }

    function toggleRec() {
      if (busy) return;
      if (Atk.Speech.Rec.recording) {
        busy = true;
        Atk.Speech.Rec.stop().then(function (blob) {
          busy = false;
          clearInterval(recTimer); timerBox.hidden = true;
          recBtn.classList.remove("rec");
          recBtn.innerHTML = ""; recBtn.appendChild(U.icon("mic"));
          if (blob && blob.size > 0) {
            recBlob = blob;
            U.toast(t("toast.saved"));
          } else {
            U.toast(t("shadow.noRec"));
          }
          paint();
        });
        return;
      }
      if (!Atk.Speech.Rec.supported) { U.toast(Atk.Speech.mic.inApp ? t("shadow.noRecApp") : t("shadow.noRec")); return; }
      Atk.Speech.Rec.start().then(function () {
        recBlob = null;
        recBtn.classList.add("rec");
        recBtn.innerHTML = ""; recBtn.appendChild(U.icon("stop"));
        timerBox.hidden = false;
        const started = Date.now();
        recTimer = setInterval(function () {
          const sec = Math.floor((Date.now() - started) / 1000);
          timerBox.textContent = t("shadow.recording") + " " + Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
        }, 250);
      }).catch(function (err) {
        const name = err && err.name;
        if (name === "NotAllowedError" || name === "SecurityError") {
          U.toast(Atk.Speech.mic.inApp ? t("shadow.micAppDenied") : t("shadow.micDenied"));
          if (Atk.Speech.mic.inApp) showMicHelp();
        } else if (name === "NotFoundError") {
          U.toast(t("shadow.micMissing"));
        } else if (name === "NotReadableError") {
          U.toast(t("shadow.micBusy"));
        } else {
          U.toast(Atk.Speech.mic.inApp ? t("shadow.noRecApp") : t("shadow.noRec"));
        }
      });
    }

    function compare() {
      if (!hasVoiceNow()) { U.toast(noVoice()); return; }
      Atk.Speech.speak(lines[idx].t, Atk.ttsOf(lang), App.rate(), App.voice()).then(function () {
        setTimeout(function () { if (recBlob) Atk.Speech.playBlob(recBlob); }, 450);
      });
    }

    function next() {
      reps++;
      App.addXp(3);
      const store = Atk.Store.pair(key);
      const k = (p.kind === "phrases" ? "phrases" : p.kind + ":" + p.id);
      store.shadow[k] = (store.shadow[k] || 0) + 1;
      Atk.Store.save();
      if (idx >= lines.length - 1) { done(); return; }
      idx++;
      recBlob = null;
      paint();
      playModel();
    }

    function done() {
      U.sheet(function (close) {
        return el("div", { class: "center" }, [
          el("div", { class: "empty", style: "border:0;background:none;padding:8px 0 16px" }, [
            el("div", { class: "ic" }, [U.icon("check")]),
            el("h3", { text: t("shadow.done", { n: U.fmtN(reps) }) }),
            el("p", { text: t("shadow.note") })
          ]),
          el("button", { class: "btn", text: t("common.done"), onclick: function () { close(); App.go(back); } })
        ]);
      });
    }

    nextBtn.classList.add("full");
    actions.appendChild(mineBtn); actions.appendChild(cmpBtn); actions.appendChild(nextBtn);
    paint();

    return el("div", { class: "screen" }, [
      el("div", { class: "reader-head" }, [
        el("button", { class: "iconbtn", "aria-label": t("common.back"), onclick: function () { Atk.Speech.cancel(); App.go(back); } }, [U.icon("back")]),
        el("div", { class: "grow" }, [
          el("h2", { class: "h1s", lang: lang, dir: Atk.dirOf(lang), text: title }),
          el("div", { class: "sub", text: t("reader.pos", { a: U.fmtN(idx + 1), b: U.fmtN(lines.length) }) })
        ])
      ]),
      steps,
      el("div", { class: "shadow-stage" }, [
        targetBox, trBox,
        el("div", { class: "speaker" }, [recBtn]),
        timerBox,
        el("div", { class: "row", style: "gap:9px;margin-top:8px" }, [listenBtn])
      ]),
      actions,
      Atk.Speech.mic.inApp ? micHelp : null,
      noVoiceBox,
      el("div", { class: "honest" }, [U.icon("info"), el("div", { text: t("shadow.note") })])
    ]);
  };

  /* ---------- الكلمات ---------- */
  V.vocab = function () {
    const App = Atk.App, pack = App.pack(), key = App.key(), lang = App.tgt();
    const cards = Atk.Store.cards(key);
    const ids = pack.vocab.map(function (v) { return v.id; });
    const due = Atk.Srs.dueIds(cards, ids);
    const learned = ids.filter(function (id) { return cards[id] && cards[id].reps > 0; }).length;
    const next = Atk.Srs.nextDue(cards);

    return el("div", { class: "screen" }, [
      el("div", { class: "row", style: "margin-bottom:12px" }, [
        el("div", { class: "grow" }, [
          el("h2", { class: "h1s", text: t("vocab.title") }),
          el("p", { class: "small muted", text: t("vocab.sub", { n: U.fmtN(pack.vocab.length), pair: Atk.langName(App.src()) + " ← " + Atk.langName(lang) }) })
        ])
      ]),
      el("div", { class: "card", style: "display:flex;align-items:center;gap:12px" }, [
        el("div", { class: "grow" }, [
          el("div", { style: "font-size:15px;font-weight:700", text: due.length ? t("vocab.due", { n: U.fmtN(due.length) }) : t("vocab.none") }),
          el("div", { class: "tiny muted", text: next ? t("vocab.nextDue", { when: Atk.Srs.fmtIn(next) }) : t("vocab.sub", { n: U.fmtN(learned), pair: "" }) })
        ]),
        el("button", {
          class: "btn", style: "width:auto;padding:11px 16px",
          text: due.length ? t("vocab.review") : t("vocab.practice"),
          onclick: function () { App.go("#/review"); }
        })
      ]),
      el("div", { class: "section-h" }, [el("h2", { text: t("vocab.allWords") })]),
      el("div", { class: "list" }, pack.vocab.map(function (v) {
        const st = Atk.Srs.state(cards[v.id]);
        return el("div", { class: "story", style: "cursor:default" }, [
          el("span", { class: "cover", text: v.level }),
          el("div", { class: "meta" }, [
            el("h3", { lang: lang, dir: Atk.dirOf(lang), text: v.t }),
            el("p", { lang: App.src(), dir: Atk.dirOf(App.src()), text: v.tr })
          ]),
          el("span", {
            class: "chip",
            style: "font-size:10.5px;padding:3px 8px" + (st >= 2 ? ";background:#e3f1e7;color:#0f5132;border-color:#cfe6d6" : ""),
            text: st === 0 ? t("vocab.new") : st >= 2 ? t("vocab.known") : "•"
          }),
          el("button", { class: "iconbtn", style: "width:36px;height:36px;flex:0 0 36px", "aria-label": t("reader.play"), onclick: function () {
            Atk.Speech.speak(v.t, Atk.ttsOf(lang), App.rate(), App.voice());
          } }, [U.icon("volume")])
        ]);
      }))
    ]);
  };

  /* ---------- المراجعة ---------- */
  V.review = function () {
    const App = Atk.App, pack = App.pack(), key = App.key(), lang = App.tgt();
    const cards = Atk.Store.cards(key);
    const byId = {};
    pack.vocab.forEach(function (v) { byId[v.id] = v; Atk.Srs.ensure(cards, v.id); });
    Atk.Store.save();

    let queue = Atk.Srs.dueIds(cards, pack.vocab.map(function (v) { return v.id; }));
    if (!queue.length) {
      queue = pack.vocab.slice(0, 10).map(function (v) { return v.id; });
    }
    let i = 0, revealed = false, doneCount = 0;
    const startedWith = queue.length;

    const wrap = el("div", { class: "screen review-wrap" });
    function paint() {
      U.clear(wrap);
      if (i >= queue.length) {
        const next = Atk.Srs.nextDue(cards);
        wrap.appendChild(el("div", { class: "empty", style: "margin-top:20px" }, [
          el("div", { class: "ic" }, [U.icon("check")]),
          el("h3", { text: t("vocab.sessionDone") }),
          el("p", { text: t("vocab.sessionDoneSub", { n: U.fmtN(doneCount), when: Atk.Srs.fmtIn(next) }) }),
          el("button", { class: "btn", style: "margin-top:14px", text: t("common.done"), onclick: function () { App.go("#/vocab"); } })
        ]));
        return;
      }
      const id = queue[i], v = byId[id], card = cards[id];
      const head = el("div", { class: "row", style: "margin-bottom:10px" }, [
        el("button", { class: "iconbtn", "aria-label": t("common.close"), onclick: function () { App.go("#/vocab"); } }, [U.icon("close")]),
        el("div", { class: "grow center small muted", text: t("vocab.card", { a: U.fmtN(i + 1), b: U.fmtN(startedWith) }) })
      ]);

      const face = el("div", { class: "flash" }, [
        el("div", { class: "word" + (lang === "ar" ? " ar" : ""), lang: lang, dir: Atk.dirOf(lang), text: v.t }),
        v.rom ? el("div", { class: "tiny muted ltr", lang: "en", text: v.rom }) : null,
        el("button", { class: "minibtn", onclick: function () { Atk.Speech.speak(v.t, Atk.ttsOf(lang), App.rate(), App.voice()); } }, [U.icon("volume"), el("span", { text: t("reader.play") })]),
        revealed
          ? el("div", null, [
              el("div", { class: "answer", lang: App.src(), dir: Atk.dirOf(App.src()), text: v.tr }),
              v.ex ? el("div", { class: "example", lang: lang, dir: Atk.dirOf(lang), text: v.ex }) : null,
              v.exTr ? el("div", { class: "tiny muted", lang: App.src(), dir: Atk.dirOf(App.src()), text: v.exTr }) : null
            ])
          : el("button", { class: "btn ghost", style: "width:auto;padding:11px 18px", text: t("vocab.showAnswer"), onclick: function () { revealed = true; paint(); } }),
        el("div", { class: "hint", text: revealed ? "" : t("vocab.tapReveal") })
      ]);

      const grades = el("div", { class: "grades" }, [
        gradeBtn("again", 0), gradeBtn("hard", 1), gradeBtn("good", 2), gradeBtn("easy", 3)
      ]);

      function gradeBtn(cls, g) {
        return el("button", {
          class: cls,
          disabled: !revealed,
          onclick: function () {
            Atk.Srs.grade(card, g);
            Atk.Store.pair(key).reviews = (Atk.Store.pair(key).reviews || 0) + 1;
            Atk.Store.save();
            App.addXp(1);
            doneCount++;
            i++; revealed = false;
            paint();
          }
        }, [
          document.createTextNode(t("vocab.grade" + g)),
          el("small", { text: t("vocab.grade" + g + "s") })
        ]);
      }

      wrap.appendChild(el("div", null, [head, face, grades]));
      const pct = Math.round((i / startedWith) * 100);
      wrap.appendChild(el("div", { class: "progbar", style: "margin-top:14px" }, [el("i", { style: "width:" + pct + "%" })]));
    }
    paint();
    return wrap;
  };
})();
