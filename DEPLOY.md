# 发布说明 · Editable by Design Gallery

这个仓库有两层:

| 分支 | 内容 | 作用 |
|------|------|------|
| `main` | `*.md`(文章 + gallery 内容)+ `DEPLOY.md` / `sync-gallery.sh` | **唯一真相来源**,保持干净 |
| `gh-pages` | `index.html` · `pattern.html` · `assets/` · `.nojekyll` + 四个内容 `.md`(副本) | 发布到 GitHub Pages 的站点 |

站点是**纯静态、零构建**:浏览器里用 marked + DOMPurify + highlight.js 渲染 `.md`。

**两个页面各自对应哪份内容:**

| 地址 | 页面 | 读取的 `.md` |
|------|------|-------------|
| `https://chong.works/editable-by-design/` | **文章**(默认英文,`?lang=zh` 切中文) | `DATA_STRUCTURE_AS_PROTOCOL_EN.md` / `.md` |
| `.../pattern.html` | **Gallery**(卡片网格) | `UI_PATTERNS_GALLERY_EN.md` / `.md` |
| `.../pattern.html?p=<slug>` | 单个模式详情 | 同上,取对应 `## ` 小节 |

`pattern.html` 一个页面两种形态:**带 `?p=` 出详情,不带就是网格**。所以历史深链一条都没断。

---

## 一、本地预览(发布前先检查)

站点需要通过 http 访问(`fetch` 不能跑在 `file://`)。

```bash
cd ~/Projects/editable-by-design
git checkout gh-pages   # 报 "already used by worktree" 见下方注
python3 -m http.server 8745
# 打开 http://localhost:8745/                    ← 文章(落地页)
#       http://localhost:8745/pattern.html       ← Gallery 卡片网格
#       http://localhost:8745/pattern.html?p=7-pricing-page-config-driven
#       http://localhost:8745/?lang=zh           ← 中文
# 检查完:
git checkout main
```

> 文章和 gallery 都在这一个仓库里,不需要再去 `cguodesign.github.io` 预览。
> 那边只剩首页 `index.html` 的"Recent Tinkering"条目指过来。

> `git checkout gh-pages` 如果报 **`already used by worktree at ...`**,是之前留下的 worktree 注册
> (目录可能早就被临时清理删掉了,记录还在)。`git worktree list` 会把它标成 `prunable`,
> `git worktree prune` 清掉即可。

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

**推完一定要验一下真的上线了**,别只看 GitHub 界面:

```bash
curl -s -o /dev/null -w "%{http_code}\n" -L https://chong.works/editable-by-design/
curl -s -L https://chong.works/editable-by-design/ | grep -o "gallery.css?v=[0-9]*"
```

> `gh api repos/cguodesign/editable-by-design/pages` 的 `status` **不可信**——它可能一直显示
> `building` 而实际那次构建早就失败了(deploy job 分配不到 runner)。真实状态看
> `gh run list --repo cguodesign/editable-by-design`;重试用
> `gh api -X POST repos/cguodesign/editable-by-design/pages/builds`,不需要空 commit。
> 详见 `~/Projects/skill-cjm/docs/gh-pages-playbook.md`。

---

## 三、以后更新内容(sync)

内容的真相来源是 `main` 上那四个 `.md`(两篇文章 + 两份 gallery)。`gh-pages` 上是**副本**,
所以改完内容要同步一次:

```bash
cd ~/Projects/editable-by-design
# 1. 在 main 上编辑并提交
git add UI_PATTERNS_GALLERY*.md DATA_STRUCTURE_AS_PROTOCOL*.md && git commit -m "update content"
git push origin main
# 2. 把内容同步到站点分支并发布
./sync-gallery.sh
```
`sync-gallery.sh` 会:切到 `gh-pages` → 从 `main` 取最新的四个 `.md` → 提交 → `push` → 切回 `main`。
(站点的 HTML/CSS/JS 很少动;真要改它们,直接 `git checkout gh-pages` 编辑即可。)

---

## 四、注意事项

- **需要 JavaScript**:页面在浏览器端渲染 Markdown。已加 `<noscript>` 兜底,指向 GitHub 源文件。
- **`.nojekyll` 不能删**:它让 GitHub 原样返回 `.md`(不走 Jekyll),否则 `fetch('UI_PATTERNS_GALLERY.md')` 会拿不到原文。
- **`.md` 是公开的**:任何人能打开 `chong.works/editable-by-design/UI_PATTERNS_GALLERY.md` 看原文——博客/gallery 本就如此,别把不想公开的内容放进去。
- **四份 `.md` 副本**:`gh-pages` 上的是副本,**只能用 `sync-gallery.sh` 更新**,不要手动在 `gh-pages` 上改内容(会和 `main` 分叉)。
- **`main` 保持干净**:站点文件只在 `gh-pages`;在 `main` 上看不到 `index.html` 是正常的。
- **模式名是英文**:中文版 `.md` 里模式标题(如 "Marketing Landing Page")本就是英文,锚点/slug 两种语言一致——这是源文件的写法,不是 bug。
- **改了 `assets/` 就必须提版本号。** 两个 HTML 用 `gallery.css?v=N` / `gallery.js?v=N` 引用样式和脚本。
  只改文件、不改 `N`,浏览器会继续用缓存里的旧版——**已经访问过站点的人根本收不到你的改动**。
  2026-08-21 实测:CSS 推上去了、`curl` 拿到的是新文件,但页面加载的仍是旧的 `?v=3`,白改一轮。
  改完 `assets/` 里任何文件,同步把两个 HTML 里的 `?v=` 都 +1:
  ```bash
  perl -pi -e 's{gallery\.css\?v=\d+}{gallery.css?v=5}g; s{gallery\.js\?v=\d+}{gallery.js?v=5}g' index.html pattern.html
  ```
  (只改 `.md` 内容不需要动——那些是运行时 `fetch` 的,已经带 `cache: "no-cache"`。)

---

## 五、链接连通性 checklist

所有跨页链接都由 `assets/gallery.js` 的 `PAGES` 常量生成(`data-nav` / `data-href` 属性),
语言参数自动带上,**改地址只改那一处**。

| 从 → 到 | 链接 | 状态 |
|---------|------|------|
| 文章 → Gallery | 顶栏 "The patterns / 模式库" · 页脚 · 文末 Next 卡片 | ✅ |
| 文章正文 → Gallery | 正文里指向 `UI_PATTERNS_GALLERY*.md` 的链接被自动改写成 `pattern.html?lang=…` | ✅ |
| Gallery → 文章 | 顶栏 "← The essay / ← 原文随笔" · 页脚 | ✅ |
| 详情 → Gallery | "← All patterns / ← 全部模式" | ✅ |
| 页脚 → GitHub / chong.works | 两个页面都有 | ✅ |
| chong.works 首页 → 文章 | "Recent Tinkering" 里的 Editable by Design 条目 | ✅ |

> 早先版本的顶栏指向 `chong.works/blog.html?post=data-structure-as-protocol`——那个页面
> **从来没建过**,一直是 404。文章现在就在本仓库的站点根目录,不再依赖博客仓库。
