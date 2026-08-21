/* ===========================================================================
   Editable by Design — shared site core.
   Used by index.html (the essay) and pattern.html (gallery grid + one pattern).
   Parses the monolithic UI_PATTERNS_GALLERY*.md into top-level sections so the
   source stays two clean files; the pages render the slice they need.
   =========================================================================== */
(function () {
  "use strict";

  var FILES = { en: "UI_PATTERNS_GALLERY_EN.md", zh: "UI_PATTERNS_GALLERY.md" };
  var ESSAY_FILES = { en: "DATA_STRUCTURE_AS_PROTOCOL_EN.md", zh: "DATA_STRUCTURE_AS_PROTOCOL.md" };
  // Where each page lives, so cross-links are defined in exactly one place.
  var PAGES = { essay: "./", gallery: "pattern.html" };
  var GROUP_ORDER = ["sequence", "tree", "graph", "grid", "registry"];

  var I18N = {
    en: {
      htmlLang: "en",
      subs: { essay: "Essay", gallery: "Product Patterns" },
      eyebrow: "Editable by Design", title: "Data Models for AI-Built Products",
      lede: "Five structural shapes behind the products people build with AI — and the data model that keeps each one editable <em>after</em> the first generation, by you and your agents.",
      pills: ["5 shapes", "Product-level", "Copy-paste prompts"],
      essayPills: ["Essay", "Human–AI collaboration"],
      essay: "← The essay", essayPlain: "The essay",
      gallery: "The patterns →", galleryPlain: "Pattern gallery",
      copy: "Copy", copied: "Copied", loading: "Loading…",
      allPatterns: "All patterns", foundations: "Foundations", more: "Prompts & references",
      prev: "Previous", next: "Next", bestFor: "Best for",
      backToGallery: "← All patterns",
      err: 'Could not load the gallery. Read it on <a href="https://github.com/cguodesign/editable-by-design">GitHub</a>.',
      errEssay: 'Could not load the essay. Read it on <a href="https://github.com/cguodesign/editable-by-design">GitHub</a>.',
      errPattern: "No pattern by that name \u2014 the link may be out of date.",
      groups: { "sequence": "Sequence", "tree": "Tree", "graph": "Graph", "grid": "Grid", "registry": "Registry" }
    },
    zh: {
      htmlLang: "zh-Hans",
      subs: { essay: "随笔", gallery: "产品结构 Patterns" },
      eyebrow: "Editable by Design", title: "AI 产品的数据模型",
      lede: "用 AI 建产品时,artifact 背后的五种结构形状——以及让每种在第一次生成<em>之后</em>仍然可编辑(对你、也对你的 agent)的数据模型。",
      pills: ["5 种形状", "产品级", "可复制的 prompt"],
      essayPills: ["随笔", "人与 AI 协作"],
      essay: "← 原文随笔", essayPlain: "原文随笔",
      gallery: "模式库 →", galleryPlain: "模式库",
      copy: "复制", copied: "已复制", loading: "加载中…",
      allPatterns: "全部模式", foundations: "基础", more: "Prompt 与参考",
      prev: "上一个", next: "下一个", bestFor: "适合",
      backToGallery: "← 全部模式",
      err: '加载失败。可在 <a href="https://github.com/cguodesign/editable-by-design">GitHub</a> 阅读。',
      errEssay: '文章加载失败。可在 <a href="https://github.com/cguodesign/editable-by-design">GitHub</a> 阅读。',
      errPattern: "没有这个模式,链接可能已经过期。",
      groups: { "sequence": "Sequence 序列", "tree": "Tree 树", "graph": "Graph 图", "grid": "Grid 网格", "registry": "Registry 注册表" }
    }
  };

  var mdCache = {};

  function resolveLang() {
    var u = new URLSearchParams(location.search).get("lang");
    if (u === "en" || u === "zh") return u;
    var s = null; try { s = localStorage.getItem("ebd-lang"); } catch (e) {}
    if (s === "en" || s === "zh") return s;
    return /^zh/i.test(navigator.language || "") ? "zh" : "en";
  }
  function saveLang(l) { try { localStorage.setItem("ebd-lang", l); } catch (e) {} }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function slugify(s) {
    return String(s).toLowerCase().trim()
      .replace(/`/g, "")
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .replace(/\s+/g, "-").replace(/-+/g, "-");
  }

  function fetchFile(path) {
    if (mdCache[path]) return Promise.resolve(mdCache[path]);
    return fetch(path, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(function (md) { mdCache[path] = md; return md; });
  }
  function fetchMd(lang) { return fetchFile(FILES[lang]); }
  function fetchEssay(lang) { return fetchFile(ESSAY_FILES[lang]); }

  // Split the essay into its H1, the leading blockquote (the hero lede) and the
  // rest, so the page chrome never restates text that already lives in the .md.
  function parseEssay(md) {
    var lines = md.split(/\r?\n/), i = 0, title = "", quote = [];
    while (i < lines.length && !lines[i].trim()) i++;
    var h1 = (lines[i] || "").match(/^#\s+(?!#)(.*)$/);
    if (h1) { title = h1[1].trim(); i++; }
    while (i < lines.length && !lines[i].trim()) i++;
    while (i < lines.length && /^>\s?/.test(lines[i])) { quote.push(lines[i].replace(/^>\s?/, "")); i++; }
    var body = lines.slice(i).join("\n").trim().replace(/^(-{3,}|\*{3,})\s*\n/, "").trim();
    return { title: title, lede: quote.join(" ").trim(), body: body };
  }

  // Split markdown into top-level (## ) sections. Returns { intro, sections[] }.
  // Each section: { kind:'pattern'|'category'|'special', title, slug, num, type, name, bestFor, body }.
  function parse(md) {
    var lines = md.split(/\r?\n/);
    var intro = [];           // before the first "## "
    var sections = [];
    var cur = null;
    function push() { if (cur) { cur.body = cur.buf.join("\n").trim(); delete cur.buf; sections.push(cur); } }
    var seenH2 = false;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var h2 = line.match(/^##\s+(?!#)(.*)$/);
      if (h2) {
        seenH2 = true; push();
        var raw = h2[1].trim();
        var pat = raw.match(/^(\d+)\.\s*(.+?)\s*`([^`]+)`\s*$/);
        cur = { title: raw, slug: slugify(raw), buf: [] };
        if (pat) {
          cur.kind = "pattern"; cur.num = pat[1]; cur.name = pat[2].trim(); cur.type = pat[3].trim();
        } else if (/^(content sections?|collection|config-driven|config driven|workflow|prompt librar|new features?|内容区块|内容集合|集合|配置驱动|流程步骤|流程|prompt 库|新增功能)/i.test(raw)) {
          cur.kind = "category";
        } else {
          cur.kind = "special";
        }
        continue;
      }
      if (!seenH2) { intro.push(line); continue; }
      cur.buf.push(line);
    }
    push();

    // pull the first "Best for" bullet for pattern cards
    sections.forEach(function (s) {
      if (s.kind !== "pattern") return;
      var m = s.body.match(/\*\*[^*]*\*\*\s*\n+\s*[-*]\s+(.+)/); // first bullet after the first bold label
      s.bestFor = m ? m[1].replace(/`/g, "").trim() : "";
    });
    return { intro: intro.join("\n").trim(), sections: sections };
  }

  function patternsByGroup(sections) {
    var groups = {}; GROUP_ORDER.forEach(function (g) { groups[g] = []; });
    sections.forEach(function (s) { if (s.kind === "pattern" && groups[s.type]) groups[s.type].push(s); });
    return groups;
  }
  function orderedPatterns(sections) { return sections.filter(function (s) { return s.kind === "pattern"; }); }

  function renderMd(md) {
    marked.setOptions({ gfm: true, breaks: false });
    return DOMPurify.sanitize(marked.parse(md), { USE_PROFILES: { html: true } });
  }

  // post-process rendered markdown inside `root`
  function enhance(root, lang) {
    var used = {};
    root.querySelectorAll("h2, h3, h4").forEach(function (h) {
      var base = slugify(h.textContent) || "section";
      var id = base, n = 2; while (used[id]) id = base + "-" + n++; used[id] = true;
      h.id = id;
      var code = h.querySelector("code");
      if ((h.tagName === "H2" || h.tagName === "H3") && /^\s*\d+\./.test(h.textContent) && code) {
        h.classList.add("pattern"); code.classList.add("type-tag");
      }
      var a = document.createElement("a");
      a.className = "anchor"; a.href = "#" + id; a.textContent = "#";
      a.setAttribute("aria-label", "Link to this section");
      h.insertBefore(a, h.firstChild);
    });
    root.querySelectorAll("pre > code").forEach(function (code) {
      var l = (code.className.match(/language-([\w-]+)/) || [])[1];
      if (l && window.hljs && hljs.getLanguage(l)) { try { hljs.highlightElement(code); } catch (e) {} }
      var pre = code.parentNode;
      pre.setAttribute("tabindex", "0"); pre.setAttribute("role", "group");
      pre.setAttribute("aria-label", (l ? l + " " : "") + "code");
      var wrap = document.createElement("div"); wrap.className = "codeblock";
      pre.parentNode.insertBefore(wrap, pre); wrap.appendChild(pre);
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "copy-btn"; btn.textContent = I18N[lang].copy;
      btn.addEventListener("click", function () {
        navigator.clipboard.writeText(code.textContent).then(function () {
          btn.textContent = I18N[lang].copied; btn.setAttribute("data-copied", "true");
          setTimeout(function () { btn.textContent = I18N[lang].copy; btn.removeAttribute("data-copied"); }, 1500);
        });
      });
      wrap.appendChild(btn);
    });
    root.querySelectorAll("table").forEach(function (tbl) {
      if (tbl.parentNode.classList.contains("table-wrap")) return;
      var w = document.createElement("div"); w.className = "table-wrap";
      w.setAttribute("role", "region"); w.setAttribute("aria-label", "Table"); w.setAttribute("tabindex", "0");
      tbl.parentNode.insertBefore(w, tbl); w.appendChild(tbl);
    });
    // the essay body links to the gallery .md — send readers to the rendered page
    root.querySelectorAll('a[href*="UI_PATTERNS_GALLERY"]').forEach(function (a) {
      a.href = PAGES.gallery + "?lang=" + lang;
    });
    root.querySelectorAll('a[href^="http"]').forEach(function (a) {
      a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener noreferrer");
    });
  }

  // shared top bar chrome + language toggle
  var curLang = "en";
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function applyChrome(L) {
    curLang = L;
    var T = I18N[L];
    document.documentElement.lang = T.htmlLang;
    var sub = document.getElementById("wm-sub");
    if (sub) sub.textContent = T.subs[sub.getAttribute("data-sub") || "gallery"];
    // Every cross-page link declares its target as data-nav (href + label) or
    // data-href (href only, for markup the page owns). One place decides both,
    // and the current language always rides along.
    qsa("[data-href]").forEach(function (a) {
      var k = a.getAttribute("data-href");
      if (PAGES[k]) a.href = PAGES[k] + "?lang=" + L;
    });
    qsa("[data-nav]").forEach(function (a) {
      var k = a.getAttribute("data-nav");
      if (!PAGES[k]) return;
      a.href = PAGES[k] + "?lang=" + L;
      a.textContent = a.hasAttribute("data-plain") ? T[k + "Plain"] : T[k];
    });
    qsa(".lang-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === L));
    });
  }
  function mountChrome(lang, onLang) {
    applyChrome(lang);
    var tg = document.getElementById("lang-toggle");
    if (tg && !tg._wired) {
      tg._wired = true;
      tg.addEventListener("click", function (e) {
        var b = e.target.closest(".lang-btn");
        if (!b) return;
        var next = b.getAttribute("data-lang");
        if (next === curLang) return;
        saveLang(next);
        var url = new URL(location.href); url.searchParams.set("lang", next);
        history.replaceState(null, "", url);
        applyChrome(next);
        onLang(next);
      });
    }
  }

  window.Gallery = {
    I18N: I18N, FILES: FILES, ESSAY_FILES: ESSAY_FILES, PAGES: PAGES, GROUP_ORDER: GROUP_ORDER,
    resolveLang: resolveLang, saveLang: saveLang, slugify: slugify, esc: esc,
    fetchMd: fetchMd, fetchEssay: fetchEssay, parse: parse, parseEssay: parseEssay,
    patternsByGroup: patternsByGroup,
    orderedPatterns: orderedPatterns, renderMd: renderMd, enhance: enhance, mountChrome: mountChrome
  };
})();
