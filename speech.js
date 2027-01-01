/* النطق من صوت الجهاز + تسجيل الميكروفون */
(function () {
  const Atk = (window.Atk = window.Atk || {});
  const synth = window.speechSynthesis || null;
  let voices = [];
  let voicesReady = false;
  const listeners = [];

  function refresh() {
    if (!synth) return;
    const v = synth.getVoices() || [];
    if (v.length) { voices = v; voicesReady = true; }
    listeners.forEach(function (fn) { try { fn(voices); } catch (e) {} });
  }

  if (synth) {
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    setTimeout(refresh, 300);
    setTimeout(refresh, 1200);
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

  function cancel() { if (synth) { try { synth.cancel(); } catch (e) {} } }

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
    supported: !!synth,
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
