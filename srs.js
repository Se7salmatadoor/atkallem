/* تكرار متباعد بسيط (SM-2 مبسّط) — كله محلي */
(function () {
  const Atk = (window.Atk = window.Atk || {});
  const DAY = 86400000;
  const MIN10 = 600000;

  function ensure(cards, id) {
    if (!cards[id]) {
      cards[id] = { id: id, ease: 2.5, ivl: 0, due: Date.now(), reps: 0, lapses: 0, seen: 0 };
    }
    return cards[id];
  }

  function grade(card, g) {
    card.seen = (card.seen || 0) + 1;
    if (g === 0) {
      card.lapses = (card.lapses || 0) + 1;
      card.ease = Math.max(1.3, (card.ease || 2.5) - 0.2);
      card.ivl = 0;
      card.due = Date.now() + MIN10;
      return card;
    }
    card.reps = (card.reps || 0) + 1;
    if (g === 1) {
      card.ease = Math.max(1.3, (card.ease || 2.5) - 0.15);
      card.ivl = card.ivl ? Math.max(1, card.ivl * 1.2) : 1;
    } else if (g === 2) {
      card.ivl = card.ivl ? card.ivl * (card.ease || 2.5) : 1;
    } else {
      card.ease = Math.min(3.2, (card.ease || 2.5) + 0.15);
      card.ivl = card.ivl ? card.ivl * (card.ease || 2.5) * 1.3 : 2;
    }
    card.ivl = Math.min(365, Math.round(card.ivl * 10) / 10);
    card.due = Date.now() + card.ivl * DAY;
    return card;
  }

  function dueIds(cards, ids, now) {
    const t = now || Date.now();
    return ids.filter(function (id) {
      const c = cards[id];
      return c && c.due <= t;
    }).sort(function (a, b) { return cards[a].due - cards[b].due; });
  }

  function nextDue(cards) {
    let min = null;
    for (const k in cards) {
      const d = cards[k].due;
      if (min === null || d < min) min = d;
    }
    return min;
  }

  function fmtIn(ms) {
    const t = window.I18N.t.bind(window.I18N);
    if (ms == null) return t("time.now");
    const diff = ms - Date.now();
    if (diff <= 60000) return t("time.now");
    if (diff < 3600000) return t("time.min", { n: Math.round(diff / 60000) });
    if (diff < DAY) return t("time.hour", { n: Math.round(diff / 3600000) });
    return t("time.day", { n: Math.round(diff / DAY) });
  }

  /* تقدّم الكارت: 0 جديد، 1 بيتبني، 2 محفوظ، 3 متمكن */
  function state(card) {
    if (!card || !card.reps) return 0;
    if (card.ivl >= 21) return 3;
    if (card.ivl >= 3) return 2;
    return 1;
  }

  Atk.Srs = { ensure: ensure, grade: grade, dueIds: dueIds, nextDue: nextDue, fmtIn: fmtIn, state: state };
})();
