/* الشاشات: الرئيسية، تعلّم، القارئ */
(function () {
  const Atk = window.Atk, U = Atk.UI, el = U.el, t = function () { return window.I18N.t.apply(null, arguments); };
  const V = (Atk.Views = Atk.Views || {});

  function ring(pct, size, stroke, color) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", size); svg.setAttribute("height", size);
    svg.innerHTML =
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="' + stroke + '"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + stroke +
      '" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - Math.max(0, Math.min(1, pct)))) + '"/>';
    return svg;
  }

  /* ---------- الرئيسية ---------- */
  V.home = function () {
    const App = Atk.App, pack = App.pack(), key = App.key();
    const goal = 30, todayXp = Atk.Store.xpToday(key), streak = Atk.Store.streak(key);
    const p = Atk.Store.pair(key);
    const cards = p.srs || {};
    const learned = Object.keys(cards).filter(function (id) { return cards[id].reps > 0; }).length;
    const vocabIds = pack.vocab.map(function (v) { return v.id; });
    const due = Atk.Srs.dueIds(cards, vocabIds).length;

    /* آخر قصة مقروءة */
    let resume = null;
    pack.stories.concat(pack.novels).forEach(function (st) {
      const rec = st.chapters ? p.novels[st.id] : p.stories[st.id];
      if (rec && rec.pos > 0 && !rec.done && (!resume || (rec.at || 0) > (resume.rec.at || 0))) {
        resume = { item: st, rec: rec };
      }
    });
    const first = pack.stories[0] || pack.novels[0] || null;
    const target = resume ? resume.item : first;
    const pos = resume ? resume.rec.pos : 0;
    const total = target ? (target.chapters ? target.chapters[0].sentences.length : target.sentences.length) : 0;

    const hero = el("section", { class: "hero" }, [
      el("div", { class: "hero-top" }, [
        el("div", { class: "ring" }, [
          ring(todayXp / goal, 64, 5, "#e2c47a"),
          el("div", { class: "val" }, [document.createTextNode(U.fmtN(todayXp)), el("small", { dir: "ltr", lang: "en", text: "/ " + U.fmtN(goal) })])
        ]),
        el("div", { class: "grow" }, [
          el("h2", { text: t("home.hello") }),
          el("p", { text: todayXp >= goal ? t("home.goalDone") : t("home.goalLeft", { n: U.fmtN(goal - todayXp) }) })
        ])
      ]),
      target ? el("button", {
        class: "cta",
        onclick: function () { App.go(target.chapters ? "#/novel/" + target.id + "/0" : "#/story/" + target.id); }
      }, [
        el("div", { class: "grow" }, [
          el("div", { class: "t", text: resume ? t("home.resume") : t("home.startFirst") }),
          el("div", { class: "s" }, resume ? [
            el("span", { lang: App.tgt(), dir: Atk.dirOf(App.tgt()), text: target.title }),
            el("span", { class: "dot", text: "·" }),
            el("span", { dir: "ltr", lang: "en", text: U.fmtN(pos) + " / " + U.fmtN(total) })
          ] : [el("span", { text: t("home.startFirstSub") })])
        ]),
        el("span", { class: "go" }, [U.icon("arrow")])
      ]) : null
    ]);

    const tiles = el("div", { class: "tiles" }, [
      el("button", { class: "tile", onclick: function () { App.go("#/shadow"); } }, [
        el("span", { class: "ic" }, [U.icon("mic")]),
        el("h3", { text: t("home.shadowCard") }),
        el("p", { text: t("home.shadowSub") })
      ]),
      el("button", { class: "tile", onclick: function () { App.go("#/learn"); } }, [
        el("span", { class: "ic" }, [U.icon("book")]),
        el("h3", { text: t("home.storiesCard") }),
        el("p", { text: t("home.storiesSub") })
      ]),
      el("button", { class: "tile wide", onclick: function () { App.go(due ? "#/review" : "#/vocab"); } }, [
        el("span", { class: "ic" }, [U.icon("cards")]),
        el("div", { class: "grow" }, [
          el("h3", { text: t("home.vocabCard") }),
          el("p", { text: due ? t("home.due", { n: U.fmtN(due) }) : t("home.noDue") })
        ]),
        due ? el("span", { class: "badge", text: U.fmtN(due) }) : null
      ])
    ]);

    const stats = el("div", { class: "stats" }, [
      el("div", { class: "stat" }, [el("b", { text: U.fmtN(streak) }), el("span", { text: t("home.streak") })]),
      el("div", { class: "stat" }, [el("b", { text: U.fmtN(p.xp || 0) }), el("span", { text: t("home.xp") })]),
      el("div", { class: "stat" }, [el("b", { text: U.fmtN(learned) }), el("span", { text: t("home.cards") })])
    ]);

    return el("div", { class: "screen" }, [
      hero, tiles, stats,
      el("div", { class: "section-h" }, [
        el("h2", { text: t("learn.stories") }),
        el("button", { class: "more", onclick: function () { App.go("#/learn"); } }, [el("span", { text: t("learn.allLevels") }), U.icon("chev")])
      ]),
      el("div", { class: "list" }, pack.stories.slice(0, 3).map(function (st) { return storyRow(st, "story"); }))
    ]);
  };

  function storyRow(st, kind) {
    const App = Atk.App, key = App.key(), p = Atk.Store.pair(key);
    const rec = kind === "novel" ? p.novels[st.id] : p.stories[st.id];
    const total = kind === "novel"
      ? st.chapters.reduce(function (n, c) { return n + c.sentences.length; }, 0)
      : st.sentences.length;
    const pos = rec ? rec.pos || 0 : 0;
    const done = rec && rec.done;
    const pct = done ? 100 : Math.round((pos / total) * 100);
    const lang = App.tgt();
    return el("button", {
      class: "story",
      onclick: function () { App.go(kind === "novel" ? "#/novel/" + st.id + "/" + ((rec && rec.chapter) || 0) : "#/story/" + st.id); }
    }, [
      el("span", { class: "cover", text: st.level }),
      el("div", { class: "meta" }, [
        el("h3", { lang: lang, dir: Atk.dirOf(lang), text: st.title }),
        el("p", null, [
          el("span", { text: (kind === "novel" ? st.chapters.length + " " + t("common.chapters") : total + " " + t("common.sentences")) }),
          done ? el("span", { text: " · " + t("learn.finished") }) : (pos > 0 ? el("span", { text: " · " + t("learn.reading") }) : null)
        ]),
        pos > 0 || done ? el("div", { class: "progbar" }, [el("i", { style: "width:" + pct + "%" })]) : null
      ]),
      el("span", { class: "chev" }, [U.icon("chev")])
    ]);
  }
  V.storyRow = storyRow;

  /* ---------- تعلّم ---------- */
  let learnLevel = "all";
  V.learn = function () {
    const App = Atk.App, pack = App.pack();
    const levels = ["all"].concat(Atk.levelOrder.filter(function (l) {
      return pack.stories.some(function (s) { return s.level === l; }) || pack.novels.some(function (n) { return n.level === l; });
    }));

    const tabs = el("div", { class: "levels", role: "group", "aria-label": t("common.level") }, levels.map(function (lv) {
      return el("button", {
        "aria-pressed": learnLevel === lv ? "true" : "false",
        text: lv === "all" ? t("learn.allLevels") : lv,
        onclick: function () { learnLevel = lv; App.render(); }
      });
    }));

    const stories = pack.stories.filter(function (s) { return learnLevel === "all" || s.level === learnLevel; });
    const novels = pack.novels.filter(function (n) { return learnLevel === "all" || n.level === learnLevel; });

    const kids = [
      el("div", { class: "row", style: "margin-bottom:10px" }, [
        el("div", { class: "grow" }, [
          el("h2", { class: "h1s", text: t("learn.title") }),
          el("p", { class: "small muted", text: t("learn.sub", { src: Atk.langName(App.src()), tgt: Atk.langName(App.tgt()) }) })
        ]),
        el("button", { class: "iconbtn", "aria-label": t("settings.languages"), onclick: App.pickPair }, [U.icon("globe")])
      ]),
      tabs
    ];

    if (novels.length) {
      kids.push(el("div", { class: "section-h" }, [el("h2", { text: t("learn.novels") })]));
      kids.push(el("div", { class: "list" }, novels.map(function (n) { return storyRow(n, "novel"); })));
    }
    kids.push(el("div", { class: "section-h" }, [el("h2", { text: t("learn.stories") })]));
    if (stories.length) {
      kids.push(el("div", { class: "list" }, stories.map(function (s) { return storyRow(s, "story"); })));
    } else {
      kids.push(el("div", { class: "empty" }, [
        el("div", { class: "ic" }, [U.icon("book")]),
        el("h3", { text: t("learn.empty") }),
        el("p", { text: t("learn.emptySub") })
      ]));
    }
    return el("div", { class: "screen" }, kids);
  };

  /* ---------- القارئ ---------- */
  V.reader = function (params) {
    const App = Atk.App, pack = App.pack(), key = App.key(), lang = App.tgt();
    const isNovel = params.kind === "novel";
    const item = isNovel ? pack.novels.filter(function (n) { return n.id === params.id; })[0]
                         : pack.stories.filter(function (s) { return s.id === params.id; })[0];
    if (!item) { App.go("#/learn"); return null; }
    const chapterIdx = isNovel ? Math.min(parseInt(params.chapter || "0", 10) || 0, item.chapters.length - 1) : 0;
    const chapter = isNovel ? item.chapters[chapterIdx] : null;
    const sentences = isNovel ? chapter.sentences : item.sentences;
    const store = Atk.Store.pair(key);
    const bucket = isNovel ? store.novels : store.stories;
    const rec = bucket[item.id] || (bucket[item.id] = { pos: 0, done: false });
    let idx = Math.max(0, Math.min(sentences.length - 1, rec.pos || 0));
    const showTr = { on: false };

    const head = el("div", { class: "reader-head" }, [
      el("button", { class: "iconbtn", "aria-label": t("common.back"), onclick: function () { App.go("#/learn"); } }, [U.icon("back")]),
      el("div", { class: "grow" }, [
        el("h2", { lang: lang, dir: Atk.dirOf(lang), text: item.title }),
        el("div", { class: "sub" },
          (isNovel ? [
            el("span", { text: t("reader.chapter", { n: U.fmtN(chapterIdx + 1) }) }),
            el("span", { text: "·" }),
            el("span", { lang: lang, dir: Atk.dirOf(lang), text: chapter.title }),
            el("span", { text: "·" })
          ] : []).concat([el("span", { text: item.level })])
        )
      ]),
      el("button", { class: "iconbtn", "aria-label": t("reader.translate"), onclick: function () {
        showTr.on = !showTr.on;
        list.querySelectorAll(".sent").forEach(function (n) { n.classList.toggle("show-tr", showTr.on); });
        this.classList.toggle("on", showTr.on);
      } }, [U.icon("globe")])
    ]);

    const list = el("div", { class: "list" });

    function renderSentences() {
      U.clear(list);
      sentences.forEach(function (s, i) {
        const node = el("div", { class: "sent" + (i === idx ? " active" : "") + (showTr.on ? " show-tr" : "") }, [
          el("div", { class: "t", lang: lang, dir: Atk.dirOf(lang), text: s.t }),
          el("div", { class: "tr", lang: App.src(), dir: Atk.dirOf(App.src()), text: s.tr }),
          s.rom ? el("div", { class: "tiny muted ltr", lang: "en", dir: "ltr", text: s.rom, style: "margin-top:6px" }) : null,
          el("div", { class: "tools" }, [
            el("button", { class: "minibtn", onclick: function (e) {
              e.stopPropagation();
              Atk.Speech.speak(s.t, Atk.ttsOf(lang), App.rate(), App.voice());
            } }, [U.icon("volume"), el("span", { text: t("reader.play") })]),
            el("button", { class: "minibtn", onclick: function (e) {
              e.stopPropagation();
              App.go((isNovel ? "#/shadow/novel/" + item.id + "/" + chapterIdx : "#/shadow/story/" + item.id) + "/" + i);
            } }, [U.icon("mic"), el("span", { text: t("reader.shadow") })]),
            el("button", { class: "minibtn", onclick: function (e) {
              e.stopPropagation();
              node.classList.toggle("show-tr");
            } }, [U.icon("info"), el("span", { text: t("reader.translate") })])
          ])
        ]);
        node.onclick = function () {
          idx = i;
          rec.pos = i; rec.at = Date.now();
          Atk.Store.save();
          list.querySelectorAll(".sent").forEach(function (n, j) { n.classList.toggle("active", j === i); });
          updateFoot();
        };
        list.appendChild(node);
      });
    }

    const foot = el("div", { class: "reader-foot" });
    function updateFoot() {
      U.clear(foot);
      const prev = el("button", { class: "btn ghost", text: t("common.prev"), onclick: function () { step(-1); } });
      prev.disabled = idx === 0;
      const isLast = idx >= sentences.length - 1;
      const next = el("button", {
        class: "btn" + (isLast ? " gold" : ""),
        text: isLast ? t("reader.finish") : t("common.next"),
        onclick: function () { if (isLast) finish(); else step(1); }
      });
      foot.appendChild(prev); foot.appendChild(next);
    }

    function step(d) {
      const n = idx + d;
      if (n < 0) return;
      if (n >= sentences.length) { finish(); return; }
      idx = n;
      rec.pos = n; rec.at = Date.now();
      Atk.Store.save();
      const nodes = list.querySelectorAll(".sent");
      nodes.forEach(function (x, j) { x.classList.toggle("active", j === n); });
      if (nodes[n]) nodes[n].scrollIntoView({ block: "center", behavior: "smooth" });
      updateFoot();
      const s = sentences[n];
      Atk.Speech.speak(s.t, Atk.ttsOf(lang), App.rate(), App.voice());
    }

    function finish() {
      const already = rec.done;
      rec.done = true; rec.pos = sentences.length - 1; rec.at = Date.now();
      Atk.Store.save();
      const gain = already ? 0 : 20;
      if (gain) App.addXp(gain);
      U.sheet(function (done) {
        return el("div", { class: "center" }, [
          el("div", { class: "empty", style: "border:0;background:none;padding:8px 0 16px" }, [
            el("div", { class: "ic" }, [U.icon("check")]),
            el("h3", { text: t("reader.doneTitle", { title: item.title }) }),
            el("p", { text: t("reader.doneSub", { n: U.fmtN(gain) }) })
          ]),
          el("div", { class: "row", style: "gap:9px" }, [
            el("button", { class: "btn", text: t("common.done"), onclick: function () { done(); App.go("#/learn"); } }),
            el("button", { class: "btn ghost", text: t("shadow.title"), onclick: function () {
              done();
              App.go((isNovel ? "#/shadow/novel/" + item.id + "/" + chapterIdx : "#/shadow/story/" + item.id) + "/0");
            } })
          ])
        ]);
      });
    }

    renderSentences();
    updateFoot();

    const chapterNav = isNovel ? el("div", { class: "row", style: "gap:9px;margin-top:6px" }, [
      chapterIdx > 0 ? el("button", { class: "btn ghost", text: t("reader.prevChapter"), onclick: function () {
        Atk.Store.pair(key).novels[item.id] = { pos: 0, done: rec.done, chapter: chapterIdx - 1, at: Date.now() };
        Atk.Store.save();
        App.go("#/novel/" + item.id + "/" + (chapterIdx - 1));
      } }) : null,
      chapterIdx < item.chapters.length - 1 ? el("button", { class: "btn", text: t("reader.nextChapter"), onclick: function () {
        Atk.Store.pair(key).novels[item.id] = { pos: 0, done: rec.done, chapter: chapterIdx + 1, at: Date.now() };
        Atk.Store.save();
        App.go("#/novel/" + item.id + "/" + (chapterIdx + 1));
      } }) : null
    ]) : null;

    return el("div", { class: "screen reader" }, [head, list, chapterNav, foot]);
  };
})();
