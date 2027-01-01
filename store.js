/* التخزين المحلي — كل شيء على الجهاز، بدون شبكة */
(function () {
  const KEY = "atkallem.v1";
  const Atk = (window.Atk = window.Atk || {});

  const DEFAULTS = {
    v: 1,
    settings: { source: null, target: null, ui: "ar", rate: 0.9, voice: "", onboarded: false, theme: "dark" },
    pairs: {}
  };

  let data = null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return clone(DEFAULTS);
      const parsed = JSON.parse(raw);
      return Object.assign(clone(DEFAULTS), parsed, {
        settings: Object.assign(clone(DEFAULTS.settings), parsed.settings || {}),
        pairs: parsed.pairs || {}
      });
    } catch (e) {
      return clone(DEFAULTS);
    }
  }

  function load() { data = read(); return data; }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { /* التخزين ممتلئ أو ممنوع — التطبيق يفضل شغال في الجلسة */ }
    return data;
  }

  function today() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function emptyPair() {
    return { xp: 0, days: {}, stories: {}, novels: {}, shadow: {}, srs: {}, reviews: 0, created: Date.now() };
  }

  const Store = {
    load: load,
    save: save,
    today: today,
    raw: function () { return data; },
    settings: function () { return data.settings; },
    setSettings: function (patch) {
      Object.assign(data.settings, patch);
      save();
      return data.settings;
    },
    pair: function (key) {
      if (!data.pairs[key]) data.pairs[key] = emptyPair();
      return data.pairs[key];
    },
    resetPair: function (key) { delete data.pairs[key]; save(); },
    resetAll: function () { data = clone(DEFAULTS); save(); return data; },
    addXp: function (key, n) {
      const p = Store.pair(key);
      p.xp = (p.xp || 0) + n;
      const d = today();
      p.days[d] = (p.days[d] || 0) + n;
      save();
      return p.xp;
    },
    xpToday: function (key) {
      const p = Store.pair(key);
      return p.days[today()] || 0;
    },
    streak: function (key) {
      const p = Store.pair(key);
      let n = 0;
      const d = new Date();
      for (let i = 0; i < 400; i++) {
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        const k = d.getFullYear() + "-" + m + "-" + day;
        if ((p.days[k] || 0) > 0) n++;
        else if (i > 0) break;
        else { /* النهارده ممكن لسه مفيش نشاط: نكمل للامبارح */ }
        d.setDate(d.getDate() - 1);
      }
      return n;
    },
    last14: function (key) {
      const p = Store.pair(key);
      const out = [];
      const d = new Date();
      for (let i = 13; i >= 0; i--) {
        const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
        const m = String(dd.getMonth() + 1).padStart(2, "0");
        const day = String(dd.getDate()).padStart(2, "0");
        const k = dd.getFullYear() + "-" + m + "-" + day;
        out.push({ key: k, date: dd, xp: p.days[k] || 0 });
      }
      return out;
    },
    cards: function (key) { return Store.pair(key).srs; }
  };

  Atk.Store = Store;
  load();
})();
