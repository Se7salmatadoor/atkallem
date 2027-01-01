/* النطق من صوت الجهاز + تسجيل الميكروفون */
(function () {
  const Atk = (window.Atk = window.Atk || {});
  const synth = window.speechSynthesis || null;
  /* جسر صوت أندرويد: WebView مافيهوش speechSynthesis، فالتطبيق بيوصّل محرك النطق بتاع النظام */
  const native = (window.AtkNative && typeof window.AtkNative.ttsAvailable === "function" && window.AtkNative.ttsAvailable()) ? window.AtkNative : null;
  let nativeLangs = null;
  let voices = [];
  let voicesReady = false;
  const listeners = [];

  function nativeVoiceList() {
    if (nativeLangs) return nativeLangs;
    nativeLangs = [];
    try {
      const raw = native.ttsVoices ? native.ttsVoices() : "[]";
      const arr = JSON.parse(raw || "[]");
      nativeLangs = arr.map(function (tag) { return { name: tag, lang: tag, localService: true, native: true }; });
    } catch (e) { nativeLangs = []; }
    return nativeLangs;
  }

  function refresh() {
    if (native) {
      const v = nativeVoiceList();
      voices = v;
      voicesReady = true;
      listeners.forEach(function (fn) { try { fn(voices); } catch (e) {} });
      return;
    }
    if (!synth) return;
    const v = synth.getVoices() || [];
    if (v.length) { voices = v; voicesReady = true; }
    listeners.forEach(function (fn) { try { fn(voices); } catch (e) {} });
  }

  if (native) {
    refresh();
    setTimeout(refresh, 900);
  } else if (synth) {
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    setTimeout(refresh, 300);
    setTimeout(refresh, 1200);
  }

  /* ---- محرك أندرويد الأصلي ---- */
  let seq = 0;
  const pending = {};
  window.AtkTtsReady = function () { nativeLangs = null; refresh(); };
  window.AtkNativeDone = function (id, ok) {
    const fn = pending[id];
    if (!fn) return;
    delete pending[id];
    fn({ ok: !!ok, reason: ok ? "" : "error" });
  };

  function nativeSpeak(text, codes, rate) {
    return new Promise(function (resolve) {
      const list = nativeVoiceList();
      let lang = null;
      for (let i = 0; i < (codes || []).length && !lang; i++) {
        const want = String(codes[i]).toLowerCase();
        const exact = list.filter(function (v) { return v.lang.toLowerCase() === want; });
        if (exact.length) { lang = exact[0].lang; break; }
        const prefix = want.split("-")[0];
        const loose = list.filter(function (v) { return v.lang.toLowerCase().indexOf(prefix) === 0; });
        if (loose.length) lang = loose[0].lang;
      }
      if (!lang) { resolve({ ok: false, reason: "no-voice" }); return; }
      const id = "u" + (++seq);
      let settled = false;
      const finish = function (ok, reason) {
        if (settled) return;
        settled = true;
        delete pending[id];
        resolve({ ok: ok, reason: reason, voice: lang });
      };
      pending[id] = finish;
      try { native.speak(text, lang, rate || 0.9, id); }
      catch (e) { finish(false, "throw"); return; }
      setTimeout(function () { finish(true, "timeout"); }, Math.max(6000, text.length * 260));
    });
  }

  function voiceFor(codes) {
    if (!voices.length) refresh();
    const list = voices.slice();
    for (let i = 0; i < codes.length; i++) {
      const want = codes[i].toLowerCase();
      const exact = list.filter(function (v) { return (v.lang || "").toLowerCase() === want; });
      if (exact.length) return preferLocal(exact);
      const prefix = codes[i].split("-")[0].toLowerCase();
      const loose = list.filter(function (v) { return (v.lang || "").toLowerCase().indexOf(prefix) === 0; });
      if (loose.length) return preferLocal(loose);
    }
    return null;
  }

  function preferLocal(arr) {
    const local = arr.filter(function (v) { return v.localService; });
    return (local.length ? local : arr)[0];
  }

  function speak(text, codes, rate, voiceName) {
    if (native) return nativeSpeak(text, codes, rate);
    return new Promise(function (resolve) {
      if (!synth) { resolve({ ok: false, reason: "no-synth" }); return; }
      try { synth.cancel(); } catch (e) {}
      const u = new SpeechSynthesisUtterance(text);
      const v = (voiceName && voices.filter(function (x) { return x.name === voiceName; })[0]) || voiceFor(codes);
      if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = (codes && codes[0]) || "en-US"; }
      u.rate = rate || 0.9;
      u.pitch = 1;
      let done = false;
      const finish = function (ok, reason) {
        if (done) return; done = true; resolve({ ok: ok, reason: reason, voice: v ? v.name : null });
      };
      u.onend = function () { finish(true); };
      u.onerror = function (e) { finish(false, (e && e.error) || "error"); };
      setTimeout(function () { finish(true, "timeout"); }, Math.max(4000, text.length * 220));
      try { synth.speak(u); } catch (e) { finish(false, "throw"); }
    });
  }

  function cancel() {
    if (native) { try { native.stop(); } catch (e) {} }
    if (synth) { try { synth.cancel(); } catch (e) {} }
  }

  /* ------- الميكروفون ------- */
  const Rec = (function () {
    let mediaRec = null, chunks = [], stream = null, startedAt = 0, mime = "";

    function pickMime() {
      if (!window.MediaRecorder) return null;
      const tries = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      for (let i = 0; i < tries.length; i++) {
        try { if (MediaRecorder.isTypeSupported(tries[i])) return tries[i]; } catch (e) {}
      }
      return "";
    }

    return {
      supported: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder),
      get recording() { return !!mediaRec && mediaRec.state === "recording"; },
      elapsed: function () { return startedAt ? Date.now() - startedAt : 0; },
      start: function () {
        return new Promise(function (resolve, reject) {
          if (!Rec.supported) { reject(new Error("no-recorder")); return; }
          mime = pickMime();
          navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
            .then(function (s) {
              stream = s;
              chunks = [];
              const opts = mime ? { mimeType: mime } : undefined;
              mediaRec = new MediaRecorder(stream, opts);
              mediaRec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
              mediaRec.start(120);
              startedAt = Date.now();
              resolve(true);
            })
            .catch(function (err) { reject(err); });
        });
      },
      stop: function () {
        return new Promise(function (resolve) {
          if (!mediaRec || mediaRec.state === "inactive") { resolve(null); return; }
          mediaRec.onstop = function () {
            const type = mime || (chunks[0] && chunks[0].type) || "audio/webm";
            const blob = new Blob(chunks, { type: type });
            chunks = [];
            if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
            mediaRec = null; startedAt = 0;
            resolve(blob);
          };
          try { mediaRec.stop(); } catch (e) { resolve(null); }
        });
      }
    };
  })();

  function playBlob(blob) {
    return new Promise(function (resolve) {
      if (!blob) { resolve(false); return; }
      const url = URL.createObjectURL(blob);
      const a = new Audio();
      a.src = url;
      a.onended = function () { URL.revokeObjectURL(url); resolve(true); };
      a.onerror = function () { URL.revokeObjectURL(url); resolve(false); };
      a.play().catch(function () { URL.revokeObjectURL(url); resolve(false); });
    });
  }

  Atk.Speech = {
    supported: !!(native || synth),
    engine: native ? "native" : (synth ? "web" : "none"),
    canOpenTtsSettings: !!(native && native.openTtsSettings),
    openTtsSettings: function () { if (native && native.openTtsSettings) { try { native.openTtsSettings(); } catch (e) {} } },
    voices: function () { return voices; },
    voicesReady: function () { return voicesReady; },
    onChange: function (fn) { listeners.push(fn); },
    voiceFor: voiceFor,
    speak: speak,
    cancel: cancel,
    playBlob: playBlob,
    Rec: Rec
  };
})();
