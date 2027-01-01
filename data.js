/* سجل اللغات وحِزم المحتوى — إضافة لغة جديدة = ملف حزمة جديد في data/packs */
(function () {
  const Atk = (window.Atk = window.Atk || {});
  Atk.packs = Atk.packs || [];

  const LANGS = {
    ar: { code: "ar", flag: "🇪🇬", badge: "ع", dir: "rtl", tts: ["ar-SA", "ar-EG", "ar"] },
    en: { code: "en", flag: "🇬🇧", badge: "EN", dir: "ltr", tts: ["en-US", "en-GB", "en"] },
    fr: { code: "fr", flag: "🇫🇷", badge: "FR", dir: "ltr", tts: ["fr-FR", "fr-CA", "fr"] },
    es: { code: "es", flag: "🇪🇸", badge: "ES", dir: "ltr", tts: ["es-ES", "es-MX", "es"] },
    de: { code: "de", flag: "🇩🇪", badge: "DE", dir: "ltr", tts: ["de-DE", "de"] },
    tr: { code: "tr", flag: "🇹🇷", badge: "TR", dir: "ltr", tts: ["tr-TR", "tr"] }
  };

  /* اللغات التي تصلح لغةً أمًّا: الواجهة متاحة بالعربية والإنجليزية فقط */
  const SOURCES = ["ar", "en"];

  Atk.langs = LANGS;
  Atk.sources = SOURCES;
  Atk.langName = function (code) {
    const key = "lang." + code;
    return window.I18N ? window.I18N.t(key) : code;
  };
  Atk.pairKey = function (s, t) { return s + "-" + t; };
  Atk.pack = function (s, t) {
    const k = Atk.pairKey(s, t);
    return Atk.packs.filter(function (p) { return p.id === k; })[0] || null;
  };
  Atk.pairs = function () { return Atk.packs.slice(); };
  Atk.targetsFor = function (src) {
    const have = {};
    Atk.packs.forEach(function (p) { if (p.source === src) have[p.target] = true; });
    return Object.keys(LANGS).filter(function (c) { return c !== src; }).map(function (c) {
      return { code: c, available: !!have[c] };
    });
  };
  Atk.dirOf = function (code) { return (LANGS[code] && LANGS[code].dir) || "ltr"; };
  Atk.ttsOf = function (code) { return (LANGS[code] && LANGS[code].tts) || [code]; };
  Atk.levelOrder = ["A1", "A2", "B1", "B2", "C1"];

  /* إحصاءات حزمة: تُستخدم في شاشة التعلّم والإعدادات */
  Atk.packStats = function (pack) {
    if (!pack) return { stories: 0, novels: 0, sentences: 0, vocab: 0, levels: [] };
    let sentences = 0;
    const levels = {};
    (pack.stories || []).forEach(function (st) {
      sentences += st.sentences.length;
      levels[st.level] = (levels[st.level] || 0) + 1;
    });
    (pack.novels || []).forEach(function (nv) {
      (nv.chapters || []).forEach(function (ch) { sentences += ch.sentences.length; });
      levels[nv.level] = (levels[nv.level] || 0) + 1;
    });
    return {
      stories: (pack.stories || []).length,
      novels: (pack.novels || []).length,
      sentences: sentences,
      vocab: (pack.vocab || []).length,
      levels: Object.keys(levels).sort(function (a, b) { return Atk.levelOrder.indexOf(a) - Atk.levelOrder.indexOf(b); })
    };
  };
})();
