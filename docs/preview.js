// Generated from src/site.ts with npm run build.
"use strict";
(() => {
  // src/core.ts
  var levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
  var descriptions = ["入门", "初级", "中级", "中高级", "高级", "精通"];
  var presets = [20, 30, 45, 60, 75, 90];
  var defaults = { enabled: true, level: 2, density: presets[2] };
  var han = new RegExp("\\p{Script=Han}{2,}", "gu");
  var endsWithLetter = /[\p{L}\p{N}]$/u;
  var startsWithLetter = /^[\p{L}\p{N}]/u;
  var segmenter = new Intl.Segmenter("zh", { granularity: "word" });
  function rankOf(text, value = 0) {
    for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 1540483477);
    value = Math.imul(value ^ value >>> 15, 668265261);
    return (value ^ value >>> 15) >>> 0;
  }
  var Lexicon = class {
    words = /* @__PURE__ */ new Map();
    longest = 2;
    constructor(rows) {
      for (const [zh, en, level2, ...variants] of rows) {
        const word = { zh, en, level: level2 };
        for (const name of [zh, ...variants]) {
          this.words.set(name, word);
          this.longest = Math.max(name.length, this.longest);
        }
      }
    }
    get(zh) {
      return this.words.get(zh);
    }
    match(text, level2) {
      const matches = [];
      const occurrences = /* @__PURE__ */ new Map();
      function add(word, start, original2) {
        if (word.level > level2) return;
        const occurrence = occurrences.get(word) ?? 0;
        occurrences.set(word, occurrence + 1);
        matches.push({ start, end: start + original2.length, word, original: original2, rank: rankOf(word.zh, occurrence) });
      }
      for (const { 0: run, index } of text.matchAll(han)) {
        const whole = run.length <= this.longest && this.words.get(run);
        if (whole) {
          add(whole, index, run);
          continue;
        }
        const bounds = [0];
        const endsOnly = /* @__PURE__ */ new Set();
        for (const { segment, index: from } of segmenter.segment(run)) {
          const end = from + segment.length;
          if (segment.length >= 2 && /[是的了和在有与或也都就上到很]$/.test(segment)) {
            bounds.push(end - 1);
            endsOnly.add(end - 1);
          }
          bounds.push(end);
        }
        for (let i = 0; i < bounds.length - 1; ) {
          const start = bounds[i];
          if (endsOnly.has(start)) {
            i++;
            continue;
          }
          let word;
          let stop = i + 1;
          for (let j = i + 1; j < bounds.length && bounds[j] - start <= this.longest; j++) {
            if (bounds[j] - start < 2) continue;
            const candidate = this.words.get(run.slice(start, bounds[j]));
            if (candidate) {
              word = candidate;
              stop = j;
            }
          }
          i = stop;
          if (word) add(word, index + start, run.slice(start, bounds[stop]));
        }
      }
      return matches;
    }
    replace(text, level2, density) {
      const matches = this.match(text, level2);
      if (!matches.length) return;
      const trimmed = text.trim();
      const rank = matches.length === 1 && trimmed.length < 6 ? matches[0].rank : rankOf(trimmed);
      const quota = Math.ceil(matches.length * density / 100 - rank / 2 ** 32);
      if (quota <= 0) return;
      const selected = quota < matches.length ? new Set([...matches].sort((a, b) => a.rank - b.rank).slice(0, quota)) : void 0;
      const marks = [];
      let cursor = 0;
      let output = "";
      for (const item of matches) {
        if (selected && !selected.has(item)) continue;
        const between = text.slice(cursor, item.start);
        output += between;
        if (endsWithLetter.test(between)) output += " ";
        const start = output.length;
        output += item.word.en;
        marks.push({ start, end: output.length, word: item.word, original: item.original });
        cursor = item.end;
        if (startsWithLetter.test(text.slice(cursor, cursor + 2))) output += " ";
      }
      if (marks.length) return { text: output + text.slice(cursor), marks };
    }
  };

  // dict:words
  var words_default = [["今天", "today", 0], ["早晨", "morning", 0], ["周末", "weekend", 0], ["朋友", "friend", 0], ["城市", "city", 0], ["地方", "place", 0], ["书店", "bookstore", 0], ["旅行", "travel", 0], ["椅子", "chair", 0], ["门口", "doorway", 0], ["电脑", "computer", 0], ["面包", "bread", 0], ["咖啡", "coffee", 0], ["天气", "weather", 0], ["海边", "seaside", 0], ["蓝色", "blue", 0], ["喜欢", "like", 0], ["开始", "start", 0], ["客人", "guest", 1], ["小镇", "small town", 1], ["散步", "take a walk", 1], ["港口", "port", 2], ["海岸", "coast", 2], ["海鸥", "seagull", 2], ["海岸线", "coastline", 3], ["英语", "English", 0], ["英文", "English", 0], ["中文", "Chinese", 0], ["问题", "question", 0], ["学英语", "learn English", 0], ["使用", "use", 0], ["打开", "open", 0], ["找到", "find", 0], ["第一", "first", 0], ["免费", "free", 0], ["旧的", "old", 0], ["选择", "choose", 1], ["部分", "part", 1], ["试试", "try", 1], ["完成", "finish", 1], ["主要", "main", 1], ["词语", "word", 1], ["发音", "pronunciation", 1], ["读者", "reader", 1], ["日记", "diary", 1], ["英语水平", "English level", 1], ["水平", "level", 2], ["变化", "change", 2], ["说明", "explain", 2], ["适合", "suit", 2], ["熟悉", "familiar", 2], ["原文", "original text", 2], ["扩展", "extend", 3], ["逐步", "gradually", 3], ["模式", "pattern", 3], ["网页", "web page", 0], ["在线", "online", 0], ["点击", "click", 0], ["关闭", "close", 0], ["最新", "latest", 0], ["地址", "address", 0], ["账号", "account", 1], ["设置", "settings", 1], ["文件", "file", 1], ["地址栏", "address bar", 1], ["下载", "download", 1], ["上传", "upload", 1], ["离线", "offline", 1], ["刷新", "refresh", 1], ["浏览器", "browser", 1], ["文件夹", "folder", 1], ["版本", "version", 1], ["程序", "program", 1], ["安装", "install", 1], ["新版本", "new version", 1], ["浏览", "browse", 2], ["反馈", "feedback", 2], ["指南", "guide", 2], ["隐私", "privacy", 2], ["加载", "load", 2], ["最新版", "latest version", 2], ["开发者", "developer", 2], ["扩展程序", "extension", 3], ["慢慢", "slowly", 1], ["灯塔", "lighthouse", 2], ["渔船", "fishing boat", 3]];

  // src/icons.ts
  var paths = {
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    audio: '<path d="M4 9h3l5-4v14l-5-4H4zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.6 2.6 0 1 1 4.2 2.2c-1 .7-1.6 1.1-1.6 2.4m0 3h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14"/>',
    globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
    sprout: '<path d="M12 21v-5C12 8 5 9 3 9q0 7 9 7m0-4c0-7 5-9 10-9q0 9-10 9Z"/>',
    level: '<path d="M4 19v-3.5M9.3 19v-7M14.7 19V8M20 19V4" stroke-width="2.8"/>',
    sliders: '<path d="M3 7h4m6 0h8M3 17h8m6 0h4"/><circle cx="10" cy="7" r="3"/><circle cx="14" cy="17" r="3"/>',
    cursor: '<path d="M4 3 11 21l2.5-7.5L21 11Z"/>',
    swap: '<path d="M3 8h17l-4-4m5 12H4l4 4"/>'
  };
  function icon(name, size = 18) {
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
  }
  function speak(en, element) {
    const synth = window.speechSynthesis;
    const voices = synth?.getVoices().filter((voice) => voice.localService && /^en(-|$)/i.test(voice.lang));
    if (!voices?.length) {
      const hint = document.createElement("span");
      hint.className = "speech-hint";
      hint.textContent = "未找到本地英语语音";
      element.after(hint);
      setTimeout(() => hint.remove(), 2100);
      return;
    }
    const speech = new SpeechSynthesisUtterance(en);
    speech.voice = voices.find((voice) => voice.lang === "en-US") || voices[0];
    speech.lang = speech.voice.lang;
    speech.rate = 0.9;
    synth.speak(speech);
  }

  // src/controls.ts
  var el = (selector) => document.querySelector(selector);
  function icons() {
    document.querySelectorAll("[data-icon]").forEach((node) => {
      node.innerHTML = icon(node.dataset.icon);
    });
  }

  // src/wordcard.ts
  var style = `
  :host{all:initial!important;position:fixed!important;z-index:2147483647!important;
    left:var(--leaf-x,0px)!important;top:var(--leaf-y,0px)!important;display:block!important;
    direction:ltr!important;pointer-events:auto!important;color-scheme:light!important;
    width:max-content!important;max-width:calc(100vw - 18px)!important;isolation:isolate!important}
  .card{position:relative;box-sizing:border-box;width:254px;max-width:calc(100vw - 18px);
    font:15px/1.5 "Segoe UI","Microsoft YaHei",sans-serif;color:#274a40;letter-spacing:0;
    padding:16px 16px 15px;background:linear-gradient(130deg,#f2faf4,#fffefb 70%);
    border:1px solid #cfe2d6;border-radius:16px;box-shadow:0 7px 28px #16393225,0 2px 5px #1639320a;
    text-align:left;cursor:default}
  header,button,.meaning{display:flex;align-items:center;gap:8px}
  strong{font:bold 23px/1.2 Georgia,serif;overflow-wrap:anywhere;color:#143d32}
  .meaning{margin-top:9px}
  .meaning span{font:bold 11px/1.7 Arial,sans-serif;color:#126446;background:#def1e4;border-radius:5px;padding:0 6px}
  button{background:transparent;font:inherit;cursor:pointer;flex-shrink:0;border:0;padding:5px;
    color:#17694e;border-radius:50%;justify-content:center}
  .sound{background:#e2f3e7}
  .close{margin-left:auto;color:#627871}
  button:hover{background:#d5f0df;color:#0c573b}
  button:focus-visible{outline:2px solid #17694e;outline-offset:2px}
  .speech-hint{position:absolute;background:#1d443b;color:white;padding:5px 9px;border-radius:6px;
    bottom:12px;right:12px;font-size:12px}
`;
  var WordCard = class {
    constructor(marksFor) {
      this.marksFor = marksFor;
      const css = new CSSStyleSheet();
      css.replaceSync(style);
      this.shadow.adoptedStyleSheets = [css];
      this.shadow.innerHTML = `<div class="card" role="dialog" lang="zh-CN" aria-label="语芽单词卡">
      <header><strong lang="en"></strong><button type="button" class="sound" aria-label="朗读英文">${icon("audio")}</button>
      <button type="button" class="close" aria-label="关闭">${icon("close", 16)}</button></header>
      <div class="meaning"><bdi></bdi><span></span></div></div>`;
      this.host.setAttribute("data-lingoleaf-ignore", "");
      this.host.addEventListener("click", (e) => e.stopPropagation());
      this.shadow.querySelector(".close").onclick = this.hide;
      const sound = this.shadow.querySelector(".sound");
      sound.onclick = () => {
        if (!this.current) return;
        this.shadow.querySelector(".speech-hint")?.remove();
        speak(this.current.mark.word.en, sound);
      };
    }
    marksFor;
    host = document.createElement("lingoleaf-card");
    shadow = this.host.attachShadow({ mode: "closed" });
    current;
    focus = new Highlight();
    listening = false;
    invalidate(node) {
      if (this.current?.node === node) this.hide();
    }
    hide = () => {
      if (!this.current) return;
      this.current = void 0;
      this.host.remove();
      this.focus.clear();
      this.shadow.querySelector(".speech-hint")?.remove();
      document.removeEventListener("keydown", this.key, true);
      document.removeEventListener("pointerdown", this.outside, true);
      window.removeEventListener("scroll", this.hide, true);
      window.removeEventListener("resize", this.hide);
    };
    show(node, mark, range, rect) {
      this.hide();
      this.current = { node, mark };
      this.focus.add(range);
      this.shadow.querySelector("strong").textContent = mark.word.en;
      this.shadow.querySelector("bdi").textContent = mark.original;
      this.shadow.querySelector(".meaning span").textContent = levels[mark.word.level];
      window.speechSynthesis?.getVoices();
      document.documentElement.append(this.host);
      const { width, height } = this.host.getBoundingClientRect();
      const x = Math.max(9, Math.min(innerWidth - width - 9, rect.left + (rect.width - width) / 2));
      const y = rect.bottom + height + 16 < innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - height - 8);
      this.host.style.setProperty("--leaf-x", x + "px", "important");
      this.host.style.setProperty("--leaf-y", y + "px", "important");
      document.addEventListener("keydown", this.key, true);
      document.addEventListener("pointerdown", this.outside, true);
      window.addEventListener("scroll", this.hide, true);
      window.addEventListener("resize", this.hide);
    }
    hit(x, y) {
      const range = document.caretRangeFromPoint(x, y);
      const node = range?.startContainer;
      if (!range || !(node instanceof Text)) return;
      const mark = this.marksFor(node)?.find((m) => m.start <= range.startOffset && range.startOffset <= m.end);
      if (!mark || mark.end > node.length) return;
      range.setStart(node, mark.start);
      range.setEnd(node, mark.end);
      for (const rect of range.getClientRects()) {
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return { node, mark, range, rect };
      }
    }
    // Menus and other controls can swallow the subsequent bubbling click.
    outside = (event) => {
      if (this.current && event.target instanceof Node && event.target !== this.host && !event.target.contains(this.current.node)) this.hide();
    };
    click = (event) => {
      if (!event.isTrusted || event.target === this.host) return;
      if (event.defaultPrevented || !(event.target instanceof Element) || event.target.closest('a[href],button,label,summary,[role~="link" i],[role~="button" i],[onclick]') || !window.getSelection()?.isCollapsed) return this.hide();
      const hit = this.hit(event.clientX, event.clientY);
      if (hit && event.target.contains(hit.node) && hit.mark !== this.current?.mark) {
        this.show(hit.node, hit.mark, hit.range, hit.rect);
      } else this.hide();
    };
    key = (event) => {
      if (event.key === "Escape") this.hide();
    };
    attach() {
      if (this.listening) return;
      this.listening = true;
      CSS.highlights.set("lingoleaf-hover", this.focus);
      document.addEventListener("click", this.click);
    }
    detach() {
      if (!this.listening) return;
      this.listening = false;
      this.hide();
      CSS.highlights.delete("lingoleaf-hover");
      document.removeEventListener("click", this.click);
    }
  };

  // src/site.ts
  icons();
  var dict = new Lexicon(words_default);
  var paragraphs = Array.from(document.querySelectorAll("#text p"), (p) => ({
    node: p.firstChild,
    text: p.textContent
  }));
  var annotations = /* @__PURE__ */ new WeakMap();
  var cardsAvailable = "Highlight" in window && "highlights" in CSS && "caretRangeFromPoint" in document;
  var card = cardsAvailable ? new WordCard((node) => annotations.get(node)) : void 0;
  var title = el("em").firstChild;
  annotations.set(title, [{ start: 0, end: title.length, original: "英语", word: dict.get("英语") }]);
  card?.attach();
  if (!card) {
    el("em").style.cursor = "auto";
    el("#tip").textContent = "请在电脑的新版 Chrome 中体验点击英文看原文。";
  }
  var buttons = levels.map((label, i) => {
    const button = document.createElement("button");
    button.textContent = label;
    button.setAttribute("aria-label", label + " " + descriptions[i]);
    button.onclick = () => {
      level = i;
      original = false;
      render();
    };
    el("#grades").append(button);
    return button;
  });
  var level = 2;
  var original = false;
  el("#original").onclick = () => {
    original = !original;
    render();
  };
  function render() {
    const highlights = card ? new Highlight() : null;
    let count = 0;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === level)));
    for (const { node, text } of paragraphs) {
      card?.invalidate(node);
      const passage = original ? void 0 : dict.replace(text, level, presets[level]);
      node.data = passage?.text || text;
      annotations.set(node, passage?.marks || []);
      for (const { start, end } of passage?.marks || []) {
        count++;
        highlights?.add(new StaticRange({ startContainer: node, endContainer: node, startOffset: start, endOffset: end }));
      }
    }
    if (highlights) CSS.highlights.set("lingoleaf-demo", highlights);
    el("#original span:last-child").textContent = original ? "继续中英试读" : "对照中文原文";
    el(".density").textContent = original ? "中文原文" : `${descriptions[level]} · 替换比例 ${presets[level]}% · 本文 ${count} 处`;
  }
  render();
})();
