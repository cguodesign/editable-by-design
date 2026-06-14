/* ===========================================================================
   Editable by Design — shared gallery core.
   Used by index.html (landing card-grid) and pattern.html (single-pattern page).
   Parses the monolithic UI_PATTERNS_GALLERY*.md into top-level sections so the
   source stays two clean files; the pages render the slice they need.
   =========================================================================== */
(function () {
  "use strict";

  var FILES = { en: "UI_PATTERNS_GALLERY_EN.md", zh: "UI_PATTERNS_GALLERY.md" };
  var GROUP_ORDER = ["content-section", "collection", "config-driven", "workflow", "prompt-library"];

  var I18N = {
    en: {
      htmlLang: "en", wmSub: "Structure Gallery",
      eyebrow: "Editable by Design", title: "UI Structure Design Gallery",
      lede: "Twenty-five UI patterns designed for the edit <em>after</em> the first generation — file structures, manifests, and ready-to-use Claude&nbsp;Code prompts that keep an interface editable by you and your agents.",
      pills: ["25 patterns", "5 types", "Copy-paste prompts"],
      essay: "The essay ↗", essayPlain: "The essay",
      copy: "Copy", copied: "Copied", loading: "Loading…",
      allPatterns: "All patterns", foundations: "Foundations", more: "Prompts & references",
      prev: "Previous", next: "Next", bestFor: "Best for",
      backToGallery: "← All patterns",
      err: 'Could not load the gallery. Read it on <a href="https://github.com/cguodesign/editable-by-design">GitHub</a>.',
      groups: { "content-section": "Content Sections", "collection": "Collections", "config-driven": "Config-Driven", "workflow": "Workflows", "prompt-library": "Prompt Libraries" }
    },
    zh: {
      htmlLang: "zh-Hans", wmSub: "结构设计 Gallery",
      eyebrow: "Editable by Design", title: "UI 结构设计 Gallery",
      lede: "二十五种为「第一次生成<em>之后</em>的修改」而设计的 UI 模式——文件结构、manifest,以及可直接复制的 Claude&nbsp;Code prompt,让界面对你和你的 agent 都保持可编辑。",
      pills: ["25 个模式", "5 种类型", "可复制的 prompt"],
      essay: "原文随笔 ↗", essayPlain: "原文随笔",
      copy: "复制", copied: "已复制", loading: "加载中…",
      allPatterns: "全部模式", foundations: "基础", more: "Prompt 与参考",
      prev: "上一个", next: "下一个", bestFor: "适合",
      backToGallery: "← 全部模式",
      err: '加载失败。可在 <a href="https://github.com/cguodesign/editable-by-design">GitHub</a> 阅读。',
      groups: { "content-section": "内容区块", "collection": "集合列表", "config-driven": "配置驱动", "workflow": "流程", "prompt-library": "Prompt 库" }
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

  function fetchMd(lang) {
    if (mdCache[lang]) return Promise.resolve(mdCache[lang]);
    return fetch(FILES[lang], { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(function (md) { mdCache[lang] = md; return md; });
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
    root.querySelectorAll('a[href^="http"]').forEach(function (a) {
      a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener noreferrer");
    });
  }

  // shared top bar chrome + language toggle
  var curLang = "en";
  function applyChrome(L) {
    curLang = L;
    var T = I18N[L];
    document.documentElement.lang = T.htmlLang;
    var sub = document.getElementById("wm-sub"); if (sub) sub.textContent = T.wmSub;
    var essayHref = "https://chong.works/blog.html?post=data-structure-as-protocol&lang=" + L;
    var el = document.getElementById("essay-link"); if (el) { el.href = essayHref; el.textContent = T.essay; }
    var fe = document.getElementById("foot-essay"); if (fe) { fe.href = essayHref; fe.textContent = T.essayPlain; }
    Array.prototype.forEach.call(document.querySelectorAll(".lang-btn"), function (b) {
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
    I18N: I18N, FILES: FILES, GROUP_ORDER: GROUP_ORDER,
    resolveLang: resolveLang, saveLang: saveLang, slugify: slugify, esc: esc,
    fetchMd: fetchMd, parse: parse, patternsByGroup: patternsByGroup,
    orderedPatterns: orderedPatterns, renderMd: renderMd, enhance: enhance, mountChrome: mountChrome
  };
})();
