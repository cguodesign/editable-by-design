# Editable by Design

**EN** | [中文](#中文)

---

A design philosophy and practical toolkit for building AI-editable UIs — structures that survive the second edit, the third edit, and the handoff.

Current AI tools over-optimize for first generation. This project is about what comes after.

---

## Core Insight

Agreeing on a data structure before starting collaborative work with an AI agent is the same as signing a contract — establishing upfront where each type of change belongs, what operations are legal, and how to verify correctness.

This is what makes sustained human-AI editing work: not smarter prompts, but a protocol both sides understand before the first edit happens.

Three dimensions every AI-editable structure needs to optimize simultaneously:

| Dimension | Who it serves | Goal | Analogous concept |
|-----------|--------------|------|-------------------|
| **Human edits directly** | Person editing files by hand | Open the file and immediately understand it | `user_seen_id`: semantic string |
| **Algorithm edits** | AI agent executing operations | O(N) lookup + O(1) op, no cascade updates | `primary_key`: stable, never changes |
| **Model reads** | LLM parsing current state | Read only the file that needs changing | `file_path`: content isolation |

Token savings come from **content isolation** — the model reads only the one file it needs to change, not the entire document. This is the partitioning logic at work, not shorter filenames.

---

## What's in This Repo

### 📄 Essay
**[Agreeing on Data Structures](./DATA_STRUCTURE_AS_PROTOCOL_EN.md)** · [中文版](./DATA_STRUCTURE_AS_PROTOCOL.md)

How a throwaway decision to split slides into separate files turned into a broader insight about human-AI collaboration. Covers the algorithm analysis, scale scenarios, and implications for AI coding agent developers and designers.

### 🗂 Editable Artifact Patterns
**[Data Models for AI-Built Products](./UI_PATTERNS_GALLERY_EN.md)** · [中文版](./UI_PATTERNS_GALLERY.md)

Five structural shapes every long-lived AI-built artifact takes — **Sequence, Tree, Graph, Grid, Registry** — each shown through four product classes you'd build with an AI agent and then maintain for years (a slide maker, an automation builder, a project tracker, a design-token manager, and more). Every one comes with:
- The data model that keeps that product's output editable, and how it breaks if you get it wrong
- File structure + `manifest.json` mapping `user_seen_id` / `primary_key` / `file_path`
- A before/after against the naive shape, and how your agent can verify editability (`validate` + a 7-point rubric)
- Ready-to-copy Claude Code prompt in English and Chinese

### 🧪 Prompt Validation Protocol
**[Testing Whether Structured Prompts Work](./PROMPT_VALIDATION_EN.md)** · [中文版](./PROMPT_VALIDATION.md)

A 7-point rubric and 5 test scenarios for measuring whether structured prompts actually produce more maintainable code than naive prompts — across different models.

---

## Quick Start

Copy a prompt from the [Gallery](./UI_PATTERNS_GALLERY_EN.md) into Claude Code. The prompts are designed to produce structures that satisfy all three editability dimensions from the start.

## Read it online

- **Essay** — [chong.works/editable-by-design](https://chong.works/editable-by-design/) (`?lang=zh` for Chinese)
- **Pattern gallery** — [chong.works/editable-by-design/pattern.html](https://chong.works/editable-by-design/pattern.html)

## Preview the site locally

The **content** (the four `.md` above) lives on `main`; the **site** that renders it (`index.html` = the essay, `pattern.html` = the gallery, `assets/`) lives on the `gh-pages` branch. The pages parse the Markdown in the browser at runtime, so serve them over HTTP — opening the files directly won't work.

```bash
# 1. Check the site out into a sibling folder — leaves your main checkout untouched
git worktree add ../ebd-site gh-pages

# 2. Copy the current content from main into it
cp UI_PATTERNS_GALLERY*.md DATA_STRUCTURE_AS_PROTOCOL*.md ../ebd-site/

# 3. Serve it (any static server works)
cd ../ebd-site && python3 -m http.server 8791
```

Open <http://localhost:8791/> for the landing grid. A single pattern is `pattern.html?p=<slug>&lang=en` — e.g. <http://localhost:8791/pattern.html?p=1-slide-maker-sequence&lang=en>; add `?lang=zh` for Chinese. Edit the `.md` on `main`, re-run step 2, and refresh.

Clean up when done: `git worktree remove ../ebd-site`.

To publish, commit the `.md` on `main` and run `./sync-gallery.sh` (it copies them onto `gh-pages` and pushes).

---

---

## 中文

**[English](#editable-by-design)** | 中文

---

一个关于如何构建 AI 可持续编辑的 UI 的设计理念和实践工具包——让结构能撑过第二次改动、第三次改动、和交接。

当前 AI 工具过度优化了首次生成。这个项目关注的是生成之后的事。

---

## 核心洞察

在和 AI agent 开始协作之前约定数据结构，就是在签合同——提前确定每类改动的归属、什么操作是合法的、改完怎么验证。

这是让人机持续编辑真正可行的前提：不是更聪明的 prompt，而是双方在第一次编辑之前就理解的协议。

每个 AI-editable 结构需要同时优化的三个维度：

| 维度 | 服务谁 | 目标 | 对应概念 |
|------|--------|------|---------|
| **人亲自改** | 直接编辑文件的人 | 打开就看懂，知道改哪行 | `user_seen_id`：语义字符串 |
| **算法改** | AI agent 执行操作 | O(N) 查找 + O(1) 操作，无级联 | `primary_key`：稳定，永不变 |
| **模型读** | LLM 解析当前状态 | 只读要改的那个文件 | `file_path`：内容隔离 |

token 节省来自**内容隔离**——模型只读需要改的那一个文件，不用加载整个文档。这是分区逻辑的作用，不是文件名变短的作用。

---

## 内容

### 📄 Essay
**[约定数据结构的重要性（英文）](./DATA_STRUCTURE_AS_PROTOCOL_EN.md)** · [中文版](./DATA_STRUCTURE_AS_PROTOCOL.md)

从一个「顺手」的决定说起——把 slides 拆成独立文件——到一个关于人机协作的更大洞察。涵盖算法分析、规模场景、以及对 AI Coding Agent 开发者和设计师的启示。

### 🗂 Editable Artifact Patterns
**[AI 产品的数据模型（英文）](./UI_PATTERNS_GALLERY_EN.md)** · [中文版](./UI_PATTERNS_GALLERY.md)

每一个长寿的 AI 生成 artifact 都落在五种结构形状之一——**Sequence、Tree、Graph、Grid、Registry**——每种用四个产品类型来展示（你会用 AI agent 去建、然后维护多年的东西:slide maker、automation builder、project tracker、design-token 管理器等）。每一个都包含：
- 让这类产品输出保持可编辑的数据模型，以及做错时它如何崩坏
- 文件结构 + 标注 `user_seen_id` / `primary_key` / `file_path` 的 manifest.json
- 与朴素结构的 before/after，以及你的 agent 怎么验证可编辑性（`validate` + 7 分 rubric）
- 可直接复制使用的 Claude Code prompt（中英双版）

### 🧪 Prompt 有效性验证
**[测试结构化 Prompt 是否有效（英文）](./PROMPT_VALIDATION_EN.md)** · [中文版](./PROMPT_VALIDATION.md)

7 分制评分标准 + 5 个测试场景，用于验证结构化 prompt 在不同模型上，是否真的比朴素 prompt 产出更可维护的代码结构。

---

## 快速开始

从 [Gallery](./UI_PATTERNS_GALLERY_EN.md) 里复制一个 prompt，粘贴进 Claude Code。这些 prompt 的设计目标是从一开始就产出满足三个可编辑维度的结构。

## 在线阅读

- **文章** — [chong.works/editable-by-design](https://chong.works/editable-by-design/)（`?lang=zh` 切中文）
- **模式库** — [chong.works/editable-by-design/pattern.html](https://chong.works/editable-by-design/pattern.html)

## 本地预览站点

**内容**（上面那四个 `.md`）在 `main` 分支；渲染它的**站点**（`index.html` = 文章、`pattern.html` = 模式库、`assets/`）在 `gh-pages` 分支。页面在浏览器里运行时解析 Markdown，所以要用 HTTP 服务——直接打开文件不行。

```bash
# 1. 把站点 checkout 到一个同级目录——不动你当前的 main 工作区
git worktree add ../ebd-site gh-pages

# 2. 把 main 上的最新内容拷进去
cp UI_PATTERNS_GALLERY*.md DATA_STRUCTURE_AS_PROTOCOL*.md ../ebd-site/

# 3. 起一个静态服务器（任何都行）
cd ../ebd-site && python3 -m http.server 8791
```

打开 <http://localhost:8791/> 是落地页；单个 pattern 是 `pattern.html?p=<slug>&lang=en`——如 <http://localhost:8791/pattern.html?p=1-slide-maker-sequence&lang=en>，加 `?lang=zh` 切中文。在 `main` 上改 `.md`、重跑第 2 步、刷新即可。

用完清理：`git worktree remove ../ebd-site`。

发布时：在 `main` 提交 `.md`，然后跑 `./sync-gallery.sh`（它会拷到 `gh-pages` 并推送）。
