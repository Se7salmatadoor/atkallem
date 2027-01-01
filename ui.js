/* أدوات الواجهة: بناء العناصر، الأيقونات، التوست، الألواح السفلية */
(function () {
  const Atk = (window.Atk = window.Atk || {});
  const t = function () { return window.I18N.t.apply(null, arguments); };

  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 18.5V5.5"/><path d="M8 7h8"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>',
    cards: '<rect x="3" y="6" width="13" height="14" rx="2.5"/><path d="M8 3h11a2 2 0 0 1 2 2v11"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.55-1.1 1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.05a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2.5"/>',
    pause: '<path d="M9 5v14"/><path d="M15 5v14"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    close: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    download: '<path d="M12 4v11"/><path d="M7.5 11l4.5 4.5L16.5 11"/><path d="M5 20h14"/>',
    volume: '<path d="M4 9.5h3l4-3.5v12l-4-3.5H4z"/><path d="M15 9a4 4 0 0 1 0 6"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5S9.6 5.8 12 3.5z"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>',
    sparkle: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.8v.1"/>',
    arrow: '<path d="M5 12h13"/><path d="M12.5 6l6 6-6 6"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.4"/><path d="M20 4.5V11h-6.5"/>'
  };

  function icon(name, cls) {
    const p = ICONS[name] || ICONS.info;
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    if (cls) s.setAttribute("class", cls);
    s.innerHTML = p; /* نصوص أيقونات ثابتة داخلية فقط */
    return s;
  }

  function el(tag, attrs, kids) {
    const n = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === "class") n.className = v;
        else if (k === "text") n.textContent = v;
        else if (k === "html") n.innerHTML = v; /* للاستخدام الداخلي فقط */
        else if (k === "onclick" || k === "oninput" || k === "onchange" || k === "onkeydown") n[k] = v;
        else if (k === "dataset") Object.assign(n.dataset, v);
        else if (k === "style") n.setAttribute("style", v);
        else if (k.slice(0, 2) === "on") n[k] = v;
        else n.setAttribute(k, v === true ? "" : v);
      }
    }
    if (kids != null) {
      (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
        if (c == null || c === false) return;
        n.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
      });
    }
    return n;
  }

  /* نص بلغة الهدف: يضبط lang و dir تلقائيًا */
  function text(textValue, langCode, cls) {
    const dir = Atk.dirOf ? Atk.dirOf(langCode) : "ltr";
    return el("div", { class: cls || "", lang: langCode, dir: dir, text: textValue });
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function fmtN(n) {
    /* أرقام لاتينية دائمًا: أوضح للقراءة على كل الخطوط، وتتجنب رموز الحروف الناقصة */
    const v = Number(n);
    if (!isFinite(v)) return String(n);
    return v.toLocaleString("en-US");
  }

  let toastTimer = null;
  function toast(msg) {
    const box = document.getElementById("toast");
    if (!box) return;
    box.textContent = msg;
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.classList.remove("show"); }, 2400);
  }

  const sheetEl = function () { return document.getElementById("sheet"); };

  function sheet(build) {
    const s = sheetEl();
    if (!s) return;
    clear(s);
    const inner = el("div", { class: "sheet-inner", role: "dialog", "aria-modal": "true" }, build(close));
    s.appendChild(inner);
    s.hidden = false;
    s.setAttribute("aria-hidden", "false");
    s.onclick = function (e) { if (e.target === s) close(); };
    const first = inner.querySelector("button, [href], select, input");
    if (first) first.focus();
    return inner;
  }

  function close() {
    const s = sheetEl();
    if (!s) return;
    s.hidden = true;
    s.setAttribute("aria-hidden", "true");
    clear(s);
    s.onclick = null;
  }

  function confirmSheet(title, body, confirmLabel, onConfirm, danger) {
    sheet(function (done) {
      return el("div", null, [
        el("h2", { text: title }),
        el("p", { class: "lead", text: body }),
        el("div", { class: "row", style: "gap:9px;margin-top:8px" }, [
          el("button", {
            class: "btn " + (danger ? "ghost dangerbtn" : ""),
            text: confirmLabel,
            onclick: function () { done(); onConfirm(); }
          }),
          el("button", { class: "btn ghost", text: t("common.cancel"), onclick: done })
        ])
      ]);
    });
  }

  function mark() {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = '<circle cx="12" cy="6.2" r="1.9" fill="#e2c47a"/><path d="M12 9.4v10.2" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>';
    return s;
  }

  Atk.UI = {
    mark: mark,
    el: el, icon: icon, text: text, clear: clear, toast: toast, fmtN: fmtN,
    sheet: sheet, closeSheet: close, confirm: confirmSheet, ICONS: ICONS
  };
})();
