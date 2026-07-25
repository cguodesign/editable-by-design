# 发布说明 · Editable by Design Gallery

这个仓库有两层:

| 分支 | 内容 | 作用 |
|------|------|------|
| `main` | `*.md`(文章 + gallery 内容)+ `DEPLOY.md` / `sync-gallery.sh` | **唯一真相来源**,保持干净 |
| `gh-pages` | `index.html` · `pattern.html` · `assets/` · `.nojekyll` + 两个 `UI_PATTERNS_GALLERY*.md`(副本) | 发布到 GitHub Pages 的站点 |

站点是**纯静态、零构建**:浏览器里用 marked + DOMPurify + highlight.js 渲染 `.md`。
上线后地址:**https://chong.works/editable-by-design**

---

## 一、本地预览(发布前先检查)

站点需要通过 http 访问(`fetch` 不能跑在 `file://`)。

**Gallery**(在本仓库,切到 `gh-pages` 分支):
```bash
cd ~/Projects/editable-by-design
git checkout gh-pages
python3 -m http.server 8745
# 打开 http://localhost:8745/              ← 落地页(卡片网格)
#       http://localhost:8745/pattern.html?p=7-pricing-page-config-driven
#       http://localhost:8745/?lang=zh     ← 中文
# 检查完:
git checkout main
```

**博客文章**(在另一个仓库 `cguodesign.github.io`):
```bash
cd ~/Projects/cguodesign.github.io
python3 -m http.server 8744
# 打开 http://localhost:8744/blog.html?post=data-structure-as-protocol
```

> 浏览器会缓存 HTML。如果改了页面没生效,强制刷新(Cmd+Shift+R)或在 URL 后加 `?_=1`。

---

## 二、发布上线

```bash
cd ~/Projects/editable-by-design
git push origin gh-pages
```
然后在 GitHub 开启 Pages(只需一次):
**仓库 Settings → Pages → Source: "Deploy from a branch" → Branch: `gh-pages` / `(root)` → Save**

几十秒后即可在 **https://chong.works/editable-by-design** 访问。
(因为用户主页 `cguodesign.github.io` 绑了 `chong.works`,项目站会自动挂到 `chong.works/<repo>` 路径下。)

博客那边:`cd ~/Projects/cguodesign.github.io && git push origin master`。

---

## 三、以后更新内容(sync)

gallery 内容的真相来源是 `main` 上的 `UI_PATTERNS_GALLERY*.md`。`gh-pages` 上是**副本**,
所以改完内容要同步一次:

```bash
cd ~/Projects/editable-by-design
# 1. 在 main 上编辑并提交
git add UI_PATTERNS_GALLERY*.md && git commit -m "update patterns"
git push origin main
# 2. 把内容同步到站点分支并发布
./sync-gallery.sh
```
`sync-gallery.sh` 会:切到 `gh-pages` → 从 `main` 取最新的两个 `.md` → 提交 → `push` → 切回 `main`。
(站点的 HTML/CSS/JS 很少动;真要改它们,直接 `git checkout gh-pages` 编辑即可。)

---

## 四、注意事项

- **需要 JavaScript**:页面在浏览器端渲染 Markdown。已加 `<noscript>` 兜底,指向 GitHub 源文件。
- **`.nojekyll` 不能删**:它让 GitHub 原样返回 `.md`(不走 Jekyll),否则 `fetch('UI_PATTERNS_GALLERY.md')` 会拿不到原文。
- **`.md` 是公开的**:任何人能打开 `chong.works/editable-by-design/UI_PATTERNS_GALLERY.md` 看原文——博客/gallery 本就如此,别把不想公开的内容放进去。
- **两份 `.md` 副本**:`gh-pages` 上的是副本,**只能用 `sync-gallery.sh` 更新**,不要手动在 `gh-pages` 上改内容(会和 `main` 分叉)。
- **`main` 保持干净**:站点文件只在 `gh-pages`;在 `main` 上看不到 `index.html` 是正常的。
- **模式名是英文**:中文版 `.md` 里模式标题(如 "Marketing Landing Page")本就是英文,锚点/slug 两种语言一致——这是源文件的写法,不是 bug。

---

## 五、链接连通性 checklist

| 从 → 到 | 链接 | 状态 |
|---------|------|------|
| Gallery → 文章 | 顶栏 "The essay / 原文随笔" → `chong.works/blog.html?post=data-structure-as-protocol&lang=…` | ✅ 文章发布后生效 |
| Gallery → GitHub | 页脚 → `github.com/cguodesign/editable-by-design` | ✅ |
| Gallery → chong.works | 页脚 | ✅ |
| 文章 → Gallery | 正文 "Editable Artifact Patterns" → `chong.works/editable-by-design?lang=…` | ✅ gallery 发布后生效 |
| 文章 → 原文 | 标题下 "Source / 原文 ↗" → GitHub 上的文章 `.md` | ✅ |
| 文章列表 → 首页 | 站点页脚 "Writing" | ✅ |

> 互相指向的两条(Gallery↔文章)依赖**两边都已上线**。建议一起发布:先 push 博客 + gallery,再开两边的 Pages。
