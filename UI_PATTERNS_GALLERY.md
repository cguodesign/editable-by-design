# UI 结构设计 Gallery

> 每个 pattern 包含：文件结构、manifest 示例、可直接复制使用的 Claude Code prompt。

## 设计哲学

这份 Gallery 的核心理念是：**为未来的编辑而设计，不只是为首次生成。**

一次性生成的 UI 往往把所有内容塞进一个大组件，之后每次改动都需要理解整个文件。AI-agent-editable 的 UI 有不同的要求——而且这个要求需要同时满足三类用户：

### 协议的核心问题：每类改动去哪儿找？

好的 UI 结构在被创建之前就要回答一个问题：**如果我想改 X，我（或 agent）应该打开哪个文件？**

这个问题有明确答案，agent 就不需要猜。这就是「数据结构即协议」的含义：结构本身定义了如何协作。

| 如果你想改… | 应该打开 | 不需要碰 |
|------------|---------|---------|
| 某个 section 的文案 | 对应的 `.md` 文件 | manifest.json、tsx |
| 显示顺序 | manifest 的 `sequence` 数组 | 内容文件、tsx |
| 某个 section 是否显示 | manifest 的 `status` 字段 | 内容文件、tsx |
| 渲染逻辑 | `.tsx` 文件 | 内容文件、manifest |

**这也是 agent token 消耗最小的原因：** 内容分区后，agent 改一个 section 只需要读那一个 md 文件，不用加载整个页面。改顺序只读 manifest，不用知道每个 section 的内容。读写范围精确收窄，不是靠「短文件名省 token」，而是靠分区逻辑避免无关内容进入上下文。

### 四个结构原则

- **每类内容住在自己的文件里**（md/json/tsx 分离），每次改动只碰一类文件，agent 读写范围精确
- **manifest.json 是目录**，管理顺序、状态、文件引用，agent 读 manifest 就能理解页面结构，不用解析组件代码
- **每个对象用稳定 string id**，不用数组 index 或位置，保证跨步骤引用不失效、人说的名字就是机器查的 key
- **validate 检查引用完整性**，是文件系统的外键约束——manifest 里出现的 id 和文件路径必须真实存在

### 三维框架：同时优化三类使用者

| 维度 | 谁在用 | 优化目标 | 对应概念 |
|------|--------|---------|---------|
| **人亲自改** | 直接编辑文件的人 | 打开文件就看懂，知道改哪行 | `user_seen_id`：语义可读的字符串 |
| **算法改** | agent 执行操作 | O(N) 查找 + O(1) 操作，无级联更新 | `primary_key`：稳定，永不变 |
| **模型读** | LLM 解析当前结构 | 只读要改的那个文件，不用加载全部 | `file_path`：内容隔离 + 短路径 |

**关键理解**：「模型读」维度的 token 节省来自**内容隔离**——模型只读它需要改的那一个文件，而不是整个文档。这是分区逻辑带来的，不是靠短文件名省 token。

---

## 快速参考

| # | Pattern | 类型 | 适合场景 |
|---|---------|------|---------|
| 1 | [Marketing Landing Page](#1-marketing-landing-page-content-section) | 内容区块 | SaaS 官网、功能发布页、活动报名页 |
| 2 | [Product Feature Page](#2-product-feature-page-content-section) | 内容区块 | 产品功能详情页、AI 功能发布页、差异化对比页 |
| 3 | [Campaign / Event Page](#3-campaign--event-page-content-section) | 内容区块 | 产品发布会、线下活动、年度 Summit |
| 4 | [Blog / Article Index](#4-blog--article-index-collection) | 内容集合 | 技术博客、产品更新日志、内容运营站点 |
| 5 | [Case Studies Page](#5-case-studies-page-collection) | 内容集合 | 客户案例展示、成功故事、行业解决方案页 |
| 6 | [Help Center](#6-help-center-collection) | 内容集合 | 产品文档、FAQ 中心、支持知识库 |
| 7 | [Pricing Page](#7-pricing-page-config-driven) | 配置驱动 | SaaS 定价页、套餐对比、企业报价页 |
| 8 | [Dashboard Page](#8-dashboard-page-config-driven) | 配置驱动 | 数据看板、运营中心、用户主页 |
| 9 | [Settings Center](#9-settings-center-config-driven) | 配置驱动 | 应用设置页、账户管理、偏好配置 |
| 10 | [Onboarding Flow](#10-onboarding-flow-workflow) | 流程步骤 | 新用户引导、产品激活流程、安装向导 |
| 11 | [Form Builder](#11-form-builder-workflow) | 流程步骤 | 多步骤表单、调查问卷、申请流程 |
| 12 | [Checkout / Purchase Flow](#12-checkout--purchase-flow-workflow) | 流程步骤 | 电商结账、SaaS 升级付款、多步骤购买 |
| 13 | [AI Chat Prompt Presets](#13-ai-chat-prompt-presets-prompt-library) | 提示词库 | AI 助手配置页、系统提示词管理、角色预设库 |
| 14 | [Template Gallery](#14-template-gallery-prompt-library) | 提示词库 | Prompt 模板库、起始模板、设计系统 starter |
| 15 | [Documentation Landing Page](#15-documentation-landing-page-content-section) | 内容区块 | 产品文档入口、开发者门户、API 文档首页 |
| 16 | [Analytics Report Page](#16-analytics-report-page-config-driven) | 配置驱动 | 数据分析报告、运营周报、用户行为分析 |
| 17 | [Component Gallery / Design System Docs](#17-component-gallery--design-system-docs-collection) | 内容集合 | 组件库文档、设计系统展示、UI Kit 参考 |
| 18 | [Email Template Builder](#18-email-template-builder-workflow) | 流程步骤 | 营销邮件、事务邮件、邮件模板管理 |
| 19 | [User Profile Page](#19-user-profile-page-config-driven) | 配置驱动 | 用户主页、作者页、公开 profile |
| 20 | [Admin List / Resource Management](#20-admin-list--resource-management-config-driven) | 配置驱动 | 后台用户列表、资源管理表格、内容审核页 |
| 21 | [Workflow Builder](#21-workflow-builder-config-driven) | 配置驱动 | 自动化流程设计、Trigger-Action 配置 |
| 22 | [Changelog / Release Notes](#22-changelog--release-notes-collection) | 内容集合 | 产品更新日志、版本发布说明 |
| 23 | [Course / Lesson Page](#23-course--lesson-page-workflow) | 流程步骤 | 在线课程、教程序列、分步骤学习路径 |
| 24 | [Comparison / Competitive Matrix](#24-comparison--competitive-matrix-config-driven) | 配置驱动 | 竞品对比、功能矩阵、方案选型页 |
| 25 | [FAQ Page / Section](#25-faq-page--section-config-driven) | 配置驱动 | 独立 FAQ 页、嵌入 section 的常见问题 |

---

## 内容区块 Content Sections

---

## 1. Marketing Landing Page `content-section`

**适合：**
- SaaS 产品官网首页
- 新功能发布落地页
- 活动/促销报名页
- A/B 测试多版本落地页

**未来最可能改什么：**
- 调整 section 顺序（把 social-proof 移到 hero 下面）
- 替换 hero 文案和 CTA 按钮文字
- 临时隐藏某个 section（如活动结束后隐藏倒计时）
- 针对不同用户群创建 variant（开发者版 / 管理者版）

**文件结构：**
```
landing/
├── manifest.json
├── content/
│   ├── hero.md
│   ├── problem.md
│   ├── solution.md
│   ├── social-proof.md
│   └── faq.md
├── ops.ts
└── LandingPage.tsx
```

**Manifest 示例：**
```json
{
  "sections": {
    "hero":         { "file": "content/hero.md",         "status": "visible" },
    "problem":      { "file": "content/problem.md",      "status": "visible" },
    "solution":     { "file": "content/solution.md",     "status": "visible" },
    "social-proof": { "file": "content/social-proof.md", "status": "visible" },
    "faq":          { "file": "content/faq.md",          "status": "hidden"  }
  },
  "sequence": ["hero", "problem", "solution", "social-proof"]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | `id` 用 `"hero"`/`"faq"` 等语义名，打开 manifest 立刻看懂每行是什么 section | ✅ |
| 算法改 | `id` 即 primary_key，`sequence` 数组只存 id，swap/hide/show 都是 O(N) 查找 + O(1) 操作，无级联 | ✅ |
| 模型读 | `file` 路径为 `content/hero.md`（短，自解释），LLM 读完整 manifest 消耗 token 最少 | ✅ |

**Claude Code Prompt：**
```
请实现一个 marketing landing page。

这不是一次性 demo。这个页面后续会被 designer 和 AI agent 反复编辑，请先设计文件结构，而不是把所有内容写进一个组件。

要求：

1. 把页面拆成独立的 section，每个 section 一个 md 文件：
   - content/hero.md（包含标题、副标题、CTA 文案）
   - content/problem.md（痛点描述）
   - content/solution.md（解决方案）
   - content/social-proof.md（客户评价 / 数据）
   - content/faq.md（常见问题，用 Markdown 标题和段落格式）

2. 创建 landing/manifest.json，管理：
   - sections 对象：key 为 section id，value 包含 { file, status }
   - sequence 数组：控制渲染顺序，只包含 status 为 visible 的 id
   - status 只有两个值：visible / hidden

3. 每个 section 用稳定 string id（如 "hero"、"faq"），不用数组 index 或标题字符串作为引用

4. hidden section 保留文件和 manifest 里的 metadata，只是不出现在 sequence 里——隐藏不等于删除

5. LandingPage.tsx 的逻辑：
   - 读取 manifest.json
   - 按 sequence 顺序渲染对应 md 文件内容
   - 不在组件里硬编码任何 section 顺序或文案

6. 创建 ops.ts，提供以下函数：
   - moveSection(id: string, afterId: string | null): void
     将 id 移动到 afterId 之后（afterId 为 null 表示移到第一位）
   - hideSection(id: string): void
     从 sequence 移除该 id，status 改为 hidden，保留文件和 sections 配置
   - showSection(id: string): void
     status 改为 visible，追加到 sequence 末尾
   - validateManifest(): ValidationResult
     检查：(a) sections 里所有 id 唯一；(b) sections 里所有 file 路径对应文件存在；
     (c) sequence 里每个 id 都在 sections 对象里；(d) 返回错误列表，空数组表示通过

7. 完成后请说明：如果我要修改 hero 文案，应该改哪个文件；如果我要把 faq 移到 hero 后面，应该调用哪个函数或手动改 manifest 的哪个字段
```

---

## 2. Product Feature Page `content-section`

**适合：**
- 产品功能详情页（每个功能一个 block）
- AI 新功能发布页
- 竞品差异化对比页
- 按用户角色（persona）展示不同功能集

**未来最可能改什么：**
- 增加新功能 block（不影响其他 block）
- 调整功能展示顺序
- 替换功能截图或演示 GIF
- 按 persona（开发者 / 产品经理 / 运营）隐藏/显示特定 block

**文件结构：**
```
features-page/
├── manifest.json
├── features/
│   ├── ai-editor.mdx
│   ├── collaboration.mdx
│   ├── analytics.mdx
│   └── integrations.mdx
├── assets/
│   ├── ai-editor.png
│   ├── collaboration.png
│   └── analytics.png
├── ops.ts
└── FeaturePage.tsx
```

**Manifest 示例：**
```json
{
  "featureOrder": ["ai-editor", "collaboration", "analytics", "integrations"],
  "defaultPersona": "all",
  "features": {
    "ai-editor":     { "file": "features/ai-editor.mdx",     "status": "visible" },
    "collaboration": { "file": "features/collaboration.mdx", "status": "visible" },
    "analytics":     { "file": "features/analytics.mdx",     "status": "visible" },
    "integrations":  { "file": "features/integrations.mdx",  "status": "hidden"  }
  }
}
```

每个 mdx 文件的 frontmatter：
```mdx
---
id: ai-editor
title: AI 编辑器
status: visible
image: ../assets/ai-editor.png
persona: all
layout: image-right
---

用 AI 直接编辑你的内容，无需切换工具。支持自然语言指令，自动更新对应文件。
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | `id` 用 `"ai-editor"`/`"collaboration"` 等语义名，frontmatter 中 `persona`/`layout` 字段直观可读 | ✅ |
| 算法改 | `featureOrder` 数组只存 id，添加/隐藏/排序功能 block 不影响其他 block 的文件 | ✅ |
| 模型读 | 改单个功能的描述只需读一个 mdx 文件，改顺序只需读 manifest，两个操作互不依赖 | ✅ |

**Claude Code Prompt：**
```
请实现一个 product feature page，展示产品的核心功能列表。

这个页面后续会被 PM 和 AI agent 持续更新——添加新功能、调整顺序、按用户角色过滤——请设计一个方便长期编辑的文件结构。

要求：

1. 每个功能一个独立的 mdx 文件，放在 features/ 目录下，frontmatter 包含：
   - id: string（稳定唯一 id，如 "ai-editor"）
   - title: string
   - status: "visible" | "hidden"
   - image: string（相对路径指向 assets/）
   - persona: "all" | "developer" | "pm" | "ops"（用于按角色过滤）
   - layout: "image-right" | "image-left" | "fullwidth"

2. mdx body 是该功能的详细描述，支持 Markdown 格式

3. 创建 manifest.json：
   - featureOrder: string[]（控制渲染顺序）
   - defaultPersona: string
   - features 对象：key 为 id，value 包含 file 和 status

4. FeaturePage.tsx：
   - 接受可选的 persona prop 做过滤
   - 读取 manifest，按 featureOrder 顺序渲染
   - 如果 status 为 hidden 则跳过
   - 根据 persona 过滤（"all" 的功能对所有 persona 可见）
   - 根据 layout 选择不同的展示模板

5. 创建 ops.ts：
   - addFeature(feature: FeatureMeta, mdxContent: string): void
     创建 mdx 文件，追加到 manifest featureOrder 末尾
   - moveFeature(id: string, afterId: string | null): void
   - hideFeature(id: string): void
   - showFeature(id: string): void
   - setPersona(id: string, persona: string): void
     修改某个功能的 persona 字段
   - validateManifest(): ValidationResult
     检查 id 唯一、文件存在、featureOrder 里的 id 都有对应 feature 配置、
     assets 里引用的图片文件存在

6. 完成后请说明：
   - 添加一个新功能需要创建哪些文件、改哪些配置
   - 如果我只想给"开发者"用户显示某个功能，应该改哪个字段
```

---

## 3. Campaign / Event Page `content-section`

**适合：**
- 产品发布会活动页
- 线下 Meetup / 大会
- 年度 Summit 或 Hackathon
- 限时促销活动页

**未来最可能改什么：**
- 更新 hero 倒计时和日期文案
- 调整 agenda 议程顺序
- 新增或替换 speaker 信息
- 活动结束后切换 CTA（从"立即报名"改为"观看回放"）

**文件结构：**
```
event-page/
├── manifest.json
├── content/
│   ├── hero.md
│   └── closing-cta.md
├── agenda/
│   ├── keynote.json
│   ├── panel-discussion.json
│   ├── workshop-a.json
│   └── workshop-b.json
├── speakers/
│   ├── jane-doe.json
│   ├── john-smith.json
│   └── emily-chen.json
├── ops.ts
└── EventPage.tsx
```

**Manifest 示例：**
```json
{
  "eventMeta": {
    "name": "Product Summit 2026",
    "date": "2026-09-15",
    "location": "上海·世博中心",
    "status": "upcoming"
  },
  "sections": {
    "hero":        { "file": "content/hero.md",        "status": "visible" },
    "agenda":      { "type": "agenda-list",            "status": "visible" },
    "speakers":    { "type": "speaker-grid",           "status": "visible" },
    "closing-cta": { "file": "content/closing-cta.md", "status": "visible" }
  },
  "sequence": ["hero", "speakers", "agenda", "closing-cta"],
  "agendaOrder": ["keynote", "panel-discussion", "workshop-a", "workshop-b"],
  "speakerOrder": ["jane-doe", "john-smith", "emily-chen"]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | speaker 和 agenda 各有独立 json 文件，id 用 `"jane-doe"`/`"keynote"` 等语义名，改一个 speaker 直接打开对应文件 | ✅ |
| 算法改 | `speakerOrder` 和 `agendaOrder` 分别控制顺序，两个集合互不干扰；`agenda[].speaker` 是外键引用，validate 可检查一致性 | ✅ |
| 模型读 | 新增一个 speaker 只需创建 `speakers/new-speaker.json` + 更新 `speakerOrder`，不需要读取所有其他 speaker 文件 | ✅ |

**Claude Code Prompt：**
```
请实现一个 campaign / event page，用于展示一个线下技术活动的详情。

这个页面在活动筹备期会被频繁更新（加 speaker、改议程、更新 CTA），请设计一个方便独立编辑每个部分的文件结构。

要求：

1. 页面结构：hero、speakers grid、agenda timeline、closing CTA，顺序由 manifest 控制

2. 文案类内容（hero、closing-cta）放 md 文件：
   - content/hero.md：包含活动名称、日期、地点、主标题、副标题
   - content/closing-cta.md：包含 CTA 文案和按钮文字

3. 每个 speaker 一个独立 json 文件，放在 speakers/ 目录，格式：
   {
     "id": "jane-doe",
     "name": "Jane Doe",
     "title": "CTO @ Acme Corp",
     "bio": "...",
     "avatar": "assets/speakers/jane-doe.jpg",
     "status": "confirmed"
   }

4. 每个 agenda 条目一个独立 json 文件，放在 agenda/ 目录，格式：
   {
     "id": "keynote",
     "title": "Opening Keynote",
     "time": "10:00-10:45",
     "speaker": "jane-doe",
     "room": "主会场",
     "description": "...",
     "status": "confirmed"
   }

5. manifest.json 管理：
   - eventMeta（活动基本信息和状态）
   - sections 对象（每个 section 的配置和 status）
   - sequence 数组（section 渲染顺序）
   - agendaOrder 数组（agenda 展示顺序）
   - speakerOrder 数组（speaker 展示顺序）

6. EventPage.tsx：
   - 读取 manifest，按 sequence 渲染各 section
   - Speaker grid 根据 speakerOrder 读取对应 json 渲染
   - Agenda timeline 根据 agendaOrder 读取对应 json 渲染
   - hidden 的 section 不渲染

7. 创建 ops.ts：
   - addSpeaker(speaker: SpeakerData): void
   - moveSpeaker(id: string, afterId: string | null): void
   - addAgendaItem(item: AgendaData): void
   - moveAgendaItem(id: string, afterId: string | null): void
   - hideSection(id: string): void / showSection(id: string): void
   - updateEventStatus(status: "upcoming" | "live" | "ended"): void
   - validateManifest(): ValidationResult
     检查：speaker id 唯一、agenda speaker 字段引用的 id 在 speakers/ 里存在、
     所有文件路径存在、sequence 里的 id 都在 sections 里

8. 完成后请说明：
   - 新增一个 speaker 需要做什么操作
   - 活动结束后，如果我要把 CTA 换成"观看回放"，应该改哪个文件
```

---

## 内容集合 Collection

---

## 4. Blog / Article Index `collection`

**适合：**
- 技术博客 / 产品博客首页
- 产品更新日志（Changelog）
- 内容运营站点文章列表
- Newsletter 归档页

**未来最可能改什么：**
- 置顶某篇文章（featured）
- 修改文章分类或 tag
- 调整首页推荐文章顺序
- 切换文章的 published 状态（草稿 / 发布）

**文件结构：**
```
blog/
├── manifest.json
├── posts/
│   ├── ai-editing-101.mdx
│   ├── product-update-v2.mdx
│   ├── case-study-acme.mdx
│   └── draft-future-roadmap.mdx
├── ops.ts
└── BlogIndex.tsx
```

**Manifest 示例：**
```json
{
  "featuredOrder": ["ai-editing-101", "case-study-acme"],
  "defaultSort": "publishedAt-desc",
  "categories": ["product", "engineering", "case-study"],
  "posts": {
    "ai-editing-101":       { "file": "posts/ai-editing-101.mdx",       "status": "published" },
    "product-update-v2":    { "file": "posts/product-update-v2.mdx",    "status": "published" },
    "case-study-acme":      { "file": "posts/case-study-acme.mdx",      "status": "published" },
    "draft-future-roadmap": { "file": "posts/draft-future-roadmap.mdx", "status": "draft"     }
  }
}
```

每篇文章的 frontmatter：
```mdx
---
id: ai-editing-101
title: AI 编辑入门：让 agent 帮你改 UI
publishedAt: 2026-05-01
author: Jane Doe
category: engineering
tags: [ai, editing, agent]
status: published
excerpt: 学习如何设计方便 AI agent 持续编辑的 UI 文件结构。
coverImage: ../assets/ai-editing-101-cover.jpg
---
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | 每篇文章是独立 mdx 文件，frontmatter 里 `id` 用 slug 格式（`"ai-editing-101"`），`featuredOrder` 数组直观展示哪些文章被推荐 | ✅ |
| 算法改 | `featuredOrder` 只存 id，调整推荐顺序只改这个数组；`posts` 对象是 O(1) lookup，文章状态切换不影响其他文章 | ✅ |
| 模型读 | 改文章内容只需读那一个 mdx 文件；调整推荐顺序只需读 manifest，不需要加载所有文章内容 | ✅ |


**Claude Code Prompt：**
```
请实现一个 blog / article index 页面，列出所有文章，支持 featured 置顶、分类过滤和草稿状态管理。

这个博客会持续更新，文章会被频繁增删、调整顺序、切换状态，请设计方便长期维护的文件结构。

要求：

1. 每篇文章一个独立 mdx 文件，放在 posts/ 目录，frontmatter 包含：
   - id: string（稳定唯一 id，建议用 slug 格式如 "ai-editing-101"）
   - title: string
   - publishedAt: string（ISO 格式日期）
   - author: string
   - category: string
   - tags: string[]
   - status: "published" | "draft" | "archived"
   - excerpt: string（用于列表页摘要）
   - coverImage: string（可选，相对路径）

2. 创建 manifest.json：
   - featuredOrder: string[]（首页推荐文章的 id 列表，控制展示顺序）
   - defaultSort: "publishedAt-desc" | "publishedAt-asc"（非 featured 文章的默认排序）
   - categories: string[]（所有合法的分类 id 列表）
   - posts 对象：key 为 id，value 包含 file 和 status（与 frontmatter 保持同步）

3. BlogIndex.tsx：
   - 从 manifest 读取所有 published 文章
   - 首屏展示 featuredOrder 中的文章（按顺序）
   - 剩余文章按 defaultSort 排序展示
   - 支持 category prop 做过滤
   - draft 和 archived 文章不出现在列表里

4. 创建 ops.ts：
   - addPost(meta: PostMeta, content: string): void
     创建 mdx 文件，更新 manifest posts 对象
   - publishPost(id: string): void
     status 改为 published（同步 manifest 和 frontmatter）
   - archivePost(id: string): void
   - featurePost(id: string, position?: number): void
     添加到 featuredOrder，position 为插入位置（默认末尾）
   - unfeaturePost(id: string): void
     从 featuredOrder 移除
   - reorderFeatured(orderedIds: string[]): void
     整体替换 featuredOrder
   - validateManifest(): ValidationResult
     检查：post id 唯一、manifest 里的 file 路径存在、
     featuredOrder 里的 id 都在 posts 里、
     featuredOrder 里的文章 status 为 published

5. 完成后请说明：
   - 新增一篇文章需要创建哪些文件、改哪些配置
   - 如果我要把某篇文章设为置顶 featured，应该调用哪个函数或改哪个字段
```

---

## 5. Case Studies Page `collection`

**适合：**
- 客户成功案例展示页
- 行业解决方案页（按行业分类）
- 合作伙伴故事页
- ROI / 数据驱动的成功故事

**未来最可能改什么：**
- 新增一个客户案例
- 调整首页推荐案例顺序
- 更新某个案例的 KPI 数据
- 按行业或产品线过滤展示

**文件结构：**
```
case-studies/
├── manifest.json
├── cases/
│   ├── acme-corp.mdx
│   ├── globex-inc.mdx
│   └── initech.mdx
├── assets/
│   ├── acme-corp-logo.svg
│   └── globex-inc-logo.svg
├── ops.ts
└── CaseStudiesPage.tsx
```

**Manifest 示例：**
```json
{
  "featuredOrder": ["acme-corp", "globex-inc"],
  "industries": ["fintech", "saas", "ecommerce", "healthcare"],
  "cases": {
    "acme-corp":  { "file": "cases/acme-corp.mdx",  "status": "visible" },
    "globex-inc": { "file": "cases/globex-inc.mdx", "status": "visible" },
    "initech":    { "file": "cases/initech.mdx",    "status": "hidden"  }
  }
}
```

每个案例的 frontmatter：
```mdx
---
id: acme-corp
company: Acme Corp
industry: fintech
logo: ../assets/acme-corp-logo.svg
heroImage: ../assets/acme-corp-hero.jpg
quote: "这个产品让我们的效率提升了 3 倍。"
quotePerson: Jane Doe, CTO
status: visible
kpis:
  - metric: 效率提升
    value: "300%"
  - metric: 节省人力
    value: "40 人/月"
  - metric: ROI
    value: "18 个月"
products: ["ai-editor", "collaboration"]
---
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | id 用公司 slug（`"acme-corp"`），frontmatter 的 kpis / quote 等字段语义清晰，直接在文件里修改 | ✅ |
| 算法改 | `featuredOrder` 和 `cases` 对象分离，隐藏一个案例只改 status，不影响其他案例文件 | ✅ |
| 模型读 | 更新某个案例的 KPI 数据只需读 `cases/acme-corp.mdx` 一个文件；调整首页推荐顺序只读 manifest | ✅ |


**Claude Code Prompt：**
```
请实现一个 case studies 展示页，列出客户成功案例，支持按行业过滤和首页推荐排序。

这个页面会随着客户增加持续更新，每个案例需要独立编辑，请设计合适的文件结构。

要求：

1. 每个案例一个独立 mdx 文件，放在 cases/ 目录，frontmatter 包含：
   - id: string（稳定唯一 id，建议公司 slug 如 "acme-corp"）
   - company: string
   - industry: string（对应 manifest 里的 industries 列表）
   - logo: string（相对路径）
   - heroImage: string（相对路径，可选）
   - quote: string（客户引言）
   - quotePerson: string（引言来源，格式：姓名, 职位）
   - status: "visible" | "hidden"
   - kpis: Array<{ metric: string, value: string }>（关键指标，2-4 条）
   - products: string[]（使用了哪些产品线，可选）

   mdx body 是案例的详细故事，可以包含挑战、解决方案、结果等

2. 创建 manifest.json：
   - featuredOrder: string[]（首页推荐案例，按顺序展示在列表最前面）
   - industries: string[]（所有合法行业分类）
   - cases 对象：key 为 id，value 包含 file 和 status

3. CaseStudiesPage.tsx：
   - 首屏展示 featuredOrder 中的案例（大卡片样式）
   - 剩余 visible 案例以网格展示
   - 支持 industry prop 过滤
   - hidden 案例不显示
   - 每个案例卡片展示：logo、company、quote、kpis（前 2 条）

4. 创建 ops.ts：
   - addCase(meta: CaseMeta, content: string): void
   - hideCase(id: string): void / showCase(id: string): void
   - featureCase(id: string, position?: number): void
   - unfeatureCase(id: string): void
   - reorderFeatured(orderedIds: string[]): void
   - validateManifest(): ValidationResult
     检查：id 唯一、file 路径存在、logo 和 heroImage 文件存在、
     featuredOrder 里的 id 在 cases 里且 status 为 visible、
     industry 值在 manifest industries 列表里

5. 完成后请说明：
   - 新增一个客户案例的完整步骤
   - 如果我要更新某个案例的 KPI 数据，应该改哪个文件的哪个字段
```

---

## 6. Help Center `collection`

**适合：**
- 产品文档 / 帮助中心
- FAQ 知识库
- API 文档入口页
- 支持中心（Support）

**未来最可能改什么：**
- 新增或更新文章内容
- 调整文章分类和归属
- 调整分类展示顺序
- 下线过时文章（archived 而非删除）

**文件结构：**
```
help-center/
├── manifest.json
├── categories.json
├── articles/
│   ├── getting-started/
│   │   ├── quick-start.md
│   │   └── install-guide.md
│   ├── account/
│   │   ├── reset-password.md
│   │   └── billing-faq.md
│   └── advanced/
│       └── api-usage.md
├── ops.ts
└── HelpCenter.tsx
```

**Manifest 示例：**
```json
{
  "categoryOrder": ["getting-started", "account", "advanced"],
  "articles": {
    "quick-start":      { "file": "articles/getting-started/quick-start.md",  "category": "getting-started", "status": "published" },
    "install-guide":    { "file": "articles/getting-started/install-guide.md", "category": "getting-started", "status": "published" },
    "reset-password":   { "file": "articles/account/reset-password.md",        "category": "account",         "status": "published" },
    "billing-faq":      { "file": "articles/account/billing-faq.md",           "category": "account",         "status": "published" },
    "api-usage":        { "file": "articles/advanced/api-usage.md",            "category": "advanced",        "status": "published" }
  }
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | article id 用语义 slug（`"quick-start"`、`"billing-faq"`），分类结构在 categories.json 里集中管理，一目了然 | ✅ |
| 算法改 | `categoryOrder` 数组控制展示顺序，文章归属通过 `category` 字段外键引用分类；validate 可检查 category 外键完整性 | ✅ |
| 模型读 | 改一篇文章内容只读那个 md 文件；调整分类顺序只读 manifest + categories.json，不需要加载所有文章 | ✅ |


**Claude Code Prompt：**
```
请实现一个 help center 页面，展示分类帮助文章列表，支持关键词搜索和文章状态管理。

这个帮助中心会持续增加文章、调整分类，请设计方便长期维护的文件结构。

要求：

1. 每篇文章一个独立 md 文件，按分类放在对应子目录，文件顶部包含 YAML frontmatter：
   - id: string（稳定唯一 id）
   - title: string
   - category: string（对应 categories.json 里的分类 id）
   - status: "published" | "draft" | "archived"
   - updatedAt: string（最后更新日期）
   - keywords: string[]（用于搜索的关键词）
   - relatedArticles: string[]（相关文章 id 列表，可选）

2. 创建 categories.json，定义所有分类：
   [
     { "id": "getting-started", "label": "快速开始", "description": "...", "icon": "rocket" },
     { "id": "account",         "label": "账号与账单", "description": "...", "icon": "user" },
     { "id": "advanced",        "label": "高级用法",  "description": "...", "icon": "code" }
   ]

3. 创建 manifest.json：
   - categoryOrder: string[]（分类展示顺序）
   - articles 对象：key 为 id，value 包含 file、category、status

4. HelpCenter.tsx：
   - 读取 manifest 和 categories.json
   - 按 categoryOrder 展示分类列表
   - 每个分类下展示 published 文章
   - 支持关键词搜索（匹配 title 和 keywords）
   - archived / draft 文章不出现在列表里
   - 支持点击文章展示详情（读取 md 文件内容）

5. 创建 ops.ts：
   - addArticle(meta: ArticleMeta, content: string): void
     创建 md 文件（放在对应分类子目录），更新 manifest
   - publishArticle(id: string): void
   - archiveArticle(id: string): void
   - moveToCategory(id: string, categoryId: string): void
     更新 manifest 和文件位置
   - addCategory(category: CategoryDef, afterId?: string): void
   - reorderCategories(orderedIds: string[]): void
   - validateManifest(): ValidationResult
     检查：article id 唯一、file 路径存在、category 值在 categories.json 里、
     relatedArticles 里引用的 id 都存在、category id 唯一

6. 完成后请说明：
   - 新增一篇文章到"高级用法"分类，需要做什么操作
   - 如果我要修改文章内容，应该找哪个文件
   - 如果要新增一个分类，需要改哪些文件
```

---

## 配置驱动 Config-driven

---

## 7. Pricing Page `config-driven`

**适合：**
- SaaS 产品定价页
- 套餐对比表
- 企业版 / 开源版对比
- 按年/按月切换计费周期

**未来最可能改什么：**
- 调整某个套餐的价格
- 新增或隐藏一个功能行
- 调整"推荐套餐"高亮
- 新增企业定制套餐

**文件结构：**
```
pricing/
├── manifest.json
├── plans/
│   ├── free.json
│   ├── pro.json
│   └── enterprise.json
├── features.json
├── ops.ts
└── PricingPage.tsx
```

**Manifest 示例：**
```json
{
  "planOrder": ["free", "pro", "enterprise"],
  "highlightedPlan": "pro",
  "billingCycles": ["monthly", "annually"],
  "defaultCycle": "annually",
  "plans": {
    "free":       { "file": "plans/free.json",       "status": "visible" },
    "pro":        { "file": "plans/pro.json",         "status": "visible" },
    "enterprise": { "file": "plans/enterprise.json",  "status": "visible" }
  }
}
```

每个套餐 json：
```json
{
  "id": "pro",
  "name": "Pro",
  "description": "适合成长中的团队",
  "pricing": {
    "monthly": { "amount": 49, "currency": "USD", "unit": "/ 用户 / 月" },
    "annually": { "amount": 39, "currency": "USD", "unit": "/ 用户 / 月", "note": "按年付费" }
  },
  "cta": { "label": "免费试用 14 天", "href": "/signup?plan=pro" },
  "features": {
    "seats":        true,
    "ai-editor":    true,
    "analytics":    "limited",
    "sso":          false,
    "priority-support": false
  }
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | 套餐 id 用 `"free"`/`"pro"`/`"enterprise"` 等语义名，features.json 集中定义所有功能行，改功能名称只需改一处 | ✅ |
| 算法改 | `planOrder` 只存 id，`highlightedPlan` 是独立字段（不是"第二个套餐"这种位置逻辑）；feature id 是 primary_key，套餐文件里 features 对象以 feature id 为 key | ✅ |
| 模型读 | 改 Pro 套餐价格只需读 `plans/pro.json`；添加新功能行只需改 `features.json` 和对应套餐文件；两个操作范围最小 | ✅ |


**Claude Code Prompt：**
```
请实现一个 pricing page，展示套餐对比表，支持按月/按年切换价格，以及套餐高亮推荐。

这个定价页会随着产品迭代频繁调整——改价格、加功能行、切换推荐套餐——请设计方便独立编辑每个套餐的文件结构。

要求：

1. 每个套餐一个独立 json 文件，放在 plans/ 目录，包含：
   - id: string（稳定唯一 id）
   - name: string
   - description: string
   - pricing 对象：按计费周期分别存储 amount、currency、unit、note
   - cta: { label, href }
   - features 对象：key 为 feature id，value 为 true | false | "limited" | string（具体数量如 "5 个"）

2. 创建 features.json，定义所有功能行（不在套餐文件里重复定义）：
   [
     { "id": "seats",            "label": "席位数",    "category": "基础",   "status": "visible" },
     { "id": "ai-editor",        "label": "AI 编辑器", "category": "功能",   "status": "visible" },
     { "id": "analytics",        "label": "数据分析",  "category": "功能",   "status": "visible" },
     { "id": "sso",              "label": "SSO 登录",  "category": "安全",   "status": "visible" },
     { "id": "priority-support", "label": "优先支持",  "category": "支持",   "status": "hidden"  }
   ]

3. 创建 manifest.json：
   - planOrder: string[]（套餐展示顺序，通常从低到高）
   - highlightedPlan: string（高亮推荐的套餐 id）
   - billingCycles: string[]
   - defaultCycle: string
   - plans 对象：key 为 id，value 包含 file 和 status

4. PricingPage.tsx：
   - 读取 manifest、所有 plan json、features.json
   - 渲染套餐对比表，列为套餐，行为 feature
   - 支持 billingCycle 切换（client-side state）
   - highlightedPlan 用视觉区分（推荐标签 + 边框高亮）
   - feature value 为 true 显示勾，false 显示叉，"limited" 显示波浪线，string 直接显示

5. 创建 ops.ts：
   - addPlan(plan: PlanData): void
   - hidePlan(id: string): void / showPlan(id: string): void
   - setHighlightedPlan(id: string): void
   - addFeature(feature: FeatureDef): void
   - hideFeature(id: string): void（从对比表隐藏，不删除数据）
   - setPlanFeatureValue(planId: string, featureId: string, value: boolean | string): void
   - validateManifest(): ValidationResult
     检查：plan id 唯一、file 路径存在、highlightedPlan 在 plans 里且 visible、
     所有 plan features 里的 feature id 都在 features.json 里

6. 完成后请说明：
   - 如果我要修改 Pro 套餐的价格，应该改哪个文件的哪个字段
   - 如果我要隐藏"优先支持"这一行但保留数据，应该怎么操作
   - "推荐套餐"高亮是通过哪个字段控制的
```

---

## 8. Dashboard Page `config-driven`

**适合：**
- 数据看板 / Analytics 主页
- 运营监控中心
- 用户个人主页（可自定义 widget）
- Admin 后台总览页

**未来最可能改什么：**
- 调整 widget 位置和大小
- 临时下线某个 widget（数据源维护）
- 为不同角色展示不同 widget 集合
- 新增一个新的数据 widget

**文件结构：**
```
dashboard/
├── manifest.json
├── widgets/
│   ├── revenue-chart.json
│   ├── active-users.json
│   ├── conversion-rate.json
│   └── recent-activity.json
├── layouts/
│   ├── default.json
│   └── mobile.json
├── ops.ts
└── Dashboard.tsx
```

**Manifest 示例：**
```json
{
  "defaultLayout": "default",
  "widgets": {
    "revenue-chart":    { "file": "widgets/revenue-chart.json",    "status": "active"    },
    "active-users":     { "file": "widgets/active-users.json",     "status": "active"    },
    "conversion-rate":  { "file": "widgets/conversion-rate.json",  "status": "active"    },
    "recent-activity":  { "file": "widgets/recent-activity.json",  "status": "disabled"  }
  }
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | widget id 用 `"revenue-chart"`/`"active-users"` 等语义名，layout json 里 widgetId 引用直观可读 | ✅ |
| 算法改 | `widgets` 对象是 O(1) lookup，disable/enable 一个 widget 不影响其他 widget；layout 文件与 widget 定义分离，布局调整不需要改 widget 内容 | ✅ |
| 模型读 | 修改某个 widget 的数据源配置只读那个 widget json；调整布局只读 layout json，不需要加载所有 widget 内容 | ✅ |


**Claude Code Prompt：**
```
请实现一个 dashboard 看板页面，展示多个数据 widget，支持 widget 的启用/禁用、布局调整和角色过滤。

这个看板会随业务发展添加新 widget、调整布局，请设计方便扩展的文件结构。

要求：

1. 每个 widget 一个独立 json 文件，放在 widgets/ 目录，包含：
   - id: string（稳定唯一 id）
   - title: string
   - type: "chart" | "stat" | "table" | "list"（决定使用哪个渲染组件）
   - dataSource: { endpoint: string, refreshInterval?: number }（数据获取配置）
   - config: object（各类型 widget 的具体配置，如 chartType、columns 等）
   - status: "active" | "disabled"
   - roles: string[]（哪些角色可见，["all"] 表示所有人可见）

2. 创建 layouts/default.json，定义 widget 布局：
   {
     "grid": "12-column",
     "rows": [
       {
         "id": "row-1",
         "widgets": [
           { "widgetId": "revenue-chart",   "colSpan": 8 },
           { "widgetId": "active-users",    "colSpan": 4 }
         ]
       },
       {
         "id": "row-2",
         "widgets": [
           { "widgetId": "conversion-rate", "colSpan": 6 },
           { "widgetId": "recent-activity", "colSpan": 6 }
         ]
       }
     ]
   }

3. 创建 manifest.json：
   - defaultLayout: string（默认使用哪个 layout 文件）
   - widgets 对象：key 为 id，value 包含 file 和 status

4. Dashboard.tsx：
   - 读取 manifest 和 defaultLayout 对应的 layout json
   - 按 layout rows 顺序渲染，跳过 status 为 disabled 的 widget
   - 根据当前用户角色过滤 widget
   - 每种 type 对应独立的子组件（ChartWidget、StatWidget 等）
   - 子组件从 widget json 的 dataSource 获取数据，config 控制展示细节

5. 创建 ops.ts：
   - addWidget(widget: WidgetData): void
   - disableWidget(id: string): void / enableWidget(id: string): void
   - addToLayout(widgetId: string, rowId: string, colSpan: number): void
   - removeFromLayout(widgetId: string): void
   - moveWidget(widgetId: string, targetRowId: string, position: number): void
   - setWidgetRoles(id: string, roles: string[]): void
   - validateManifest(): ValidationResult
     检查：widget id 唯一、file 路径存在、layout 里引用的 widgetId 都在 manifest widgets 里

6. 完成后请说明：
   - 临时下线某个 widget（数据源维护中）应该如何操作，下线后数据会被删除吗
   - 新增一个 widget 需要创建哪些文件、改哪些配置
```

---

## 9. Settings Center `config-driven`

**适合：**
- 应用设置页面（账号、通知、安全等）
- 用户偏好配置中心
- 产品内嵌的配置面板
- Admin 控制台设置页

**未来最可能改什么：**
- 新增一个设置项
- 调整设置项的分组
- 更新设置项的说明文字（长描述）
- 隐藏某个实验性设置

**文件结构：**
```
settings/
├── manifest.json
├── groups/
│   ├── account.json
│   ├── notifications.json
│   ├── security.json
│   └── advanced.json
├── descriptions/
│   ├── two-factor-auth.md
│   └── data-retention.md
├── ops.ts
└── SettingsCenter.tsx
```

**Manifest 示例：**
```json
{
  "groupOrder": ["account", "notifications", "security", "advanced"],
  "groups": {
    "account":       { "file": "groups/account.json",       "status": "visible" },
    "notifications": { "file": "groups/notifications.json", "status": "visible" },
    "security":      { "file": "groups/security.json",      "status": "visible" },
    "advanced":      { "file": "groups/advanced.json",      "status": "hidden"  }
  }
}
```

每个 group json：
```json
{
  "id": "security",
  "label": "安全设置",
  "description": "管理账号安全和登录方式",
  "icon": "shield",
  "items": [
    {
      "id": "two-factor-auth",
      "label": "双因素认证",
      "type": "toggle",
      "defaultValue": false,
      "descriptionFile": "../descriptions/two-factor-auth.md",
      "status": "visible"
    },
    {
      "id": "session-timeout",
      "label": "会话超时",
      "type": "select",
      "options": [
        { "value": "30m", "label": "30 分钟" },
        { "value": "1h",  "label": "1 小时"  },
        { "value": "8h",  "label": "8 小时"  }
      ],
      "defaultValue": "1h",
      "status": "visible"
    }
  ]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | group id 用 `"account"`/`"security"` 等语义名，item id 全局唯一，较长说明文字在 descriptions/ 下独立 md 文件 | ✅ |
| 算法改 | `groupOrder` 只存 id，group 内 items 数组各有 id，移动设置项只改 group json 中的 items 数组，不影响其他 group；validate 检查 item id 全局唯一性 | ✅ |
| 模型读 | 改某个设置项的说明文字只读对应 md 文件；新增设置项只改对应 group json，不需要读取整个设置中心 | ✅ |


**Claude Code Prompt：**
```
请实现一个 settings center 页面，展示分组设置项，支持各种输入类型，并对每个设置项进行独立管理。

这个设置页会随产品迭代不断新增和调整设置项，请设计方便长期维护的文件结构。

要求：

1. 每个设置分组一个独立 json 文件，放在 groups/ 目录，包含：
   - id: string（稳定唯一 id）
   - label: string
   - description: string
   - icon: string（图标名称）
   - items: SettingItem[]

2. SettingItem 格式：
   - id: string（全局唯一 id，在所有 group 中不重复）
   - label: string
   - type: "toggle" | "select" | "input" | "radio" | "multiselect"
   - defaultValue: any
   - options: Array<{ value, label }>（仅 select、radio、multiselect 需要）
   - descriptionFile: string（可选，相对路径指向 descriptions/ 下的 md 文件，用于较长的说明）
   - description: string（可选，短描述直接写在 json 里）
   - status: "visible" | "hidden"
   - experimental: boolean（可选，标记为实验性设置）

3. 较长的设置说明文字（超过 2 句话）放 descriptions/ 下的 md 文件，在 descriptionFile 字段引用

4. 创建 manifest.json：
   - groupOrder: string[]（分组展示顺序）
   - groups 对象：key 为 id，value 包含 file 和 status

5. SettingsCenter.tsx：
   - 读取 manifest 和各 group json
   - 按 groupOrder 渲染分组列表（侧边栏导航 + 右侧内容区）
   - hidden group 和 hidden item 不渲染
   - 根据 type 选择对应的输入组件
   - experimental 设置显示实验性标签
   - 如果 item 有 descriptionFile，读取 md 渲染为说明文字

6. 创建 ops.ts：
   - addSettingItem(groupId: string, item: SettingItem): void
   - hideSettingItem(itemId: string): void / showSettingItem(itemId: string): void
   - moveItemToGroup(itemId: string, targetGroupId: string): void
   - addGroup(group: GroupData, afterId?: string): void
   - reorderGroups(orderedIds: string[]): void
   - validateManifest(): ValidationResult
     检查：group id 唯一、item id 在所有 group 中全局唯一、
     file 路径存在、descriptionFile 引用的 md 文件存在、
     groupOrder 里的 id 都在 groups 里

7. 完成后请说明：
   - 新增一个设置项到"安全设置"分组，需要改哪个文件
   - 如果某个设置项的说明文字很长，应该放在哪里
   - 如何隐藏某个实验性设置但不删除它
```

---

## 流程步骤 Workflow

---

## 10. Onboarding Flow `workflow`

**适合：**
- 新用户引导流程
- 产品激活 / 配置向导
- 安装 / 部署向导
- SaaS 试用期引导

**未来最可能改什么：**
- 调整引导步骤顺序
- 修改某一步的文案或说明
- 新增 / 删除一个引导步骤
- 对不同用户角色展示不同步骤集合

**文件结构：**
```
onboarding/
├── manifest.json
├── steps/
│   ├── welcome.md
│   ├── connect-account.md
│   ├── invite-team.md
│   ├── first-project.md
│   └── explore-features.md
├── ops.ts
└── OnboardingFlow.tsx
```

**Manifest 示例：**
```json
{
  "flowId": "main-onboarding",
  "stepOrder": ["welcome", "connect-account", "invite-team", "first-project", "explore-features"],
  "steps": {
    "welcome":          { "file": "steps/welcome.md",          "status": "active", "required": true  },
    "connect-account":  { "file": "steps/connect-account.md",  "status": "active", "required": true  },
    "invite-team":      { "file": "steps/invite-team.md",      "status": "active", "required": false },
    "first-project":    { "file": "steps/first-project.md",    "status": "active", "required": true  },
    "explore-features": { "file": "steps/explore-features.md", "status": "disabled","required": false }
  }
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | step id 用 `"welcome"`/`"connect-account"` 等语义名，`required` 字段直观标记必要步骤；运行时用户进度与 manifest 分离，互不干扰 | ✅ |
| 算法改 | `stepOrder` 只存 id，禁用/重排步骤不影响其他步骤文件；`required` 字段是步骤属性，validate 可检查必要步骤不被禁用 | ✅ |
| 模型读 | 改某步骤的引导文案只读那个 md 文件；调整步骤顺序只读 manifest，不需要加载所有步骤内容 | ✅ |


**Claude Code Prompt：**
```
请实现一个 onboarding flow，引导新用户完成产品的核心配置步骤。

这个引导流程会随产品迭代不断调整步骤，请设计一个方便独立编辑每个步骤的文件结构。

重要约束：manifest 只管理步骤结构和元数据，运行时用户进度（当前步骤、已完成步骤）必须存储在独立的 runtime state（如 localStorage 或 API），不要混在 manifest 里。

要求：

1. 每个步骤一个独立 md 文件，放在 steps/ 目录，frontmatter 包含：
   - id: string（稳定唯一 id）
   - title: string
   - subtitle: string（可选，步骤小标题）
   - estimatedTime: string（如 "约 2 分钟"）
   - required: boolean
   - persona: "all" | "developer" | "manager"（哪些用户看到此步骤）

   md body 是步骤的详细说明和指引，支持 Markdown 格式

2. 创建 manifest.json：
   - flowId: string（整个 flow 的唯一 id）
   - stepOrder: string[]（步骤渲染顺序）
   - steps 对象：key 为 id，value 包含 file、status（active/disabled）、required

3. OnboardingFlow.tsx：
   - 读取 manifest，按 stepOrder 渲染进度条和步骤内容
   - disabled 步骤跳过（不在进度条里显示）
   - 根据当前 persona prop 过滤步骤
   - 运行时进度（currentStep、completedSteps）存储在 localStorage，key 为 flowId
   - 跳过非 required 步骤的能力（显示"跳过"按钮）
   - 支持从任意已完成步骤返回

4. 创建 ops.ts：
   - addStep(step: StepMeta, content: string, afterId?: string): void
   - disableStep(id: string): void / enableStep(id: string): void
   - moveStep(id: string, afterId: string | null): void
   - setRequired(id: string, required: boolean): void
   - reorderSteps(orderedIds: string[]): void
   - resetUserProgress(flowId: string): void（清除 localStorage 里的进度）
   - validateManifest(): ValidationResult
     检查：step id 唯一、file 路径存在、stepOrder 里的 id 都在 steps 里、
     stepOrder 里的所有 id 都是 active 状态（disabled 的不应该出现在 stepOrder 里）

5. 完成后请说明：
   - 新增一个引导步骤需要做什么操作
   - 如果我要暂时关闭某个步骤（如功能下线），应该怎么操作，用户进度会受影响吗
   - 运行时进度存在哪里，如果要重置某个用户的进度应该怎么做
```

---

## 11. Form Builder `workflow`

**适合：**
- 多步骤调查问卷
- 用户申请 / 报名表单
- 产品内嵌的配置表单
- 支持条件显示的动态表单

**未来最可能改什么：**
- 新增 / 删除表单字段
- 调整字段顺序或分组
- 修改字段的 label 或 placeholder
- 添加条件显示逻辑（当 A 选 X 时才显示 B）

**文件结构：**
```
form/
├── manifest.json
├── fields/
│   ├── company-name.json
│   ├── team-size.json
│   ├── use-case.json
│   └── contact-email.json
├── sections/
│   ├── about-you.json
│   └── about-your-team.json
├── ops.ts
└── FormBuilder.tsx
```

**Manifest 示例：**
```json
{
  "formId": "signup-survey",
  "title": "告诉我们关于你的信息",
  "sectionOrder": ["about-you", "about-your-team"],
  "sections": {
    "about-you":       { "file": "sections/about-you.json",       "status": "visible" },
    "about-your-team": { "file": "sections/about-your-team.json", "status": "visible" }
  },
  "fields": {
    "company-name":  { "file": "fields/company-name.json",  "status": "visible" },
    "team-size":     { "file": "fields/team-size.json",     "status": "visible" },
    "use-case":      { "file": "fields/use-case.json",      "status": "visible" },
    "contact-email": { "file": "fields/contact-email.json", "status": "visible" }
  }
}
```

每个 section json：
```json
{
  "id": "about-your-team",
  "title": "关于你的团队",
  "description": "帮助我们了解你的团队规模和需求",
  "fieldOrder": ["team-size", "use-case"]
}
```

每个 field json：
```json
{
  "id": "team-size",
  "label": "团队规模",
  "type": "radio",
  "required": true,
  "options": [
    { "value": "1",    "label": "只有我自己" },
    { "value": "2-10", "label": "2-10 人" },
    { "value": "11-50","label": "11-50 人" },
    { "value": "50+",  "label": "50 人以上" }
  ],
  "visibleWhen": null
}
```

带条件显示的 field：
```json
{
  "id": "enterprise-contact",
  "label": "企业联系人",
  "type": "input",
  "required": false,
  "visibleWhen": {
    "fieldId": "team-size",
    "operator": "equals",
    "value": "50+"
  }
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | field id 用 `"company-name"`/`"team-size"` 等语义名，section 将字段组织分组，条件显示 visibleWhen 引用 field id | ✅ |
| 算法改 | `fields` 对象是 O(1) lookup，移动字段到另一个 section 只需改 section json 的 fieldOrder 数组；validate 检查 field id 全局唯一 | ✅ |
| 模型读 | 修改某个字段的选项只读那个 field json；调整 section 顺序只读 manifest，不需要加载所有字段定义 | ✅ |


**Claude Code Prompt：**
```
请实现一个 form builder，支持多 section 表单、多种输入类型和条件显示逻辑。

这个表单会随着业务调整不断修改字段，请设计方便独立编辑每个字段的文件结构。

要求：

1. 每个字段一个独立 json 文件，放在 fields/ 目录，包含：
   - id: string（稳定唯一 id）
   - label: string
   - type: "input" | "textarea" | "radio" | "checkbox" | "select" | "multiselect" | "date"
   - required: boolean
   - placeholder: string（可选）
   - helpText: string（可选，字段下方的提示文字）
   - options: Array<{ value, label }>（仅 radio、checkbox、select、multiselect 需要）
   - validation: { minLength?, maxLength?, pattern?, message? }（可选）
   - visibleWhen: null | { fieldId, operator, value }
     operator 支持：equals / not-equals / contains / is-empty / is-not-empty

2. 每个 section 一个独立 json 文件，放在 sections/ 目录，包含：
   - id: string
   - title: string
   - description: string（可选）
   - fieldOrder: string[]（本 section 包含的 field id，控制顺序）

3. 创建 manifest.json：
   - formId: string
   - title: string
   - sectionOrder: string[]
   - sections 对象：key 为 id，value 包含 file 和 status
   - fields 对象：key 为 id，value 包含 file 和 status（visible/hidden）

4. FormBuilder.tsx：
   - 读取 manifest、各 section json、各 field json
   - 按 sectionOrder 渲染各 section
   - 每个 section 按 fieldOrder 渲染字段
   - hidden 的 section 或 field 不渲染
   - 评估 visibleWhen 条件，动态显示/隐藏字段
   - 表单提交时输出以 field id 为 key 的数据对象

5. 创建 ops.ts：
   - addField(field: FieldData, sectionId: string, afterFieldId?: string): void
   - moveField(fieldId: string, targetSectionId: string, afterFieldId?: string): void
   - hideField(id: string): void / showField(id: string): void
   - setRequired(id: string, required: boolean): void
   - setVisibleWhen(id: string, condition: VisibleWhenCondition | null): void
   - addSection(section: SectionData, afterId?: string): void
   - reorderSections(orderedIds: string[]): void
   - validateManifest(): ValidationResult
     检查：field id 全局唯一、section id 唯一、
     section fieldOrder 里引用的 field id 都在 manifest fields 里、
     visibleWhen.fieldId 引用的 id 存在、
     每个 field 只出现在一个 section 的 fieldOrder 里、
     file 路径存在

6. 完成后请说明：
   - 新增一个字段到"关于你的团队"分组，需要做什么操作
   - 如果我要让某字段只在另一字段选了特定值后才显示，应该配置哪个字段
   - hidden 的字段数据会被收集到提交结果里吗
```

---

## 通用约束 Prompt

在开始任何 AI-agent-editable UI 项目前，可以把以下约束 prompt 复制到 Claude Code 对话开头：

```
这个 UI 后续会被人和 AI agent 反复编辑，所以不要只追求一次性生成。

遵守以下结构原则：
1. 不要把所有内容硬编码在一个 TSX/JSX 文件里
2. 经常被编辑的文案放 md/mdx 文件
3. 经常被排序、隐藏、引用的对象放独立 json/mdx 文件（每个对象一个文件）
4. 用 manifest.json 管理顺序、状态、文件引用——manifest 是整个结构的"目录"
5. 每个对象有稳定 string id，不用数组 index、title、label 当身份标识
6. 渲染组件从 manifest 和文件读取内容，不在组件里硬编码顺序或文案
7. 提供 ops/helper functions：move、hide、show、validate
8. validate 检查文件存在、id 唯一、引用有效——把它当作文件系统的外键约束
9. 让人可以在编辑器里根据文件名快速找到要改的对象
10. 完成后说明：未来如果我要改某个 section/item，应该改哪个文件
```

---

## 12. Checkout / Purchase Flow `workflow`

**适合：** 电商结账、SaaS 升级购买、多步骤付款、企业采购流程

**未来最可能改什么：** 调整 step 顺序、新增 upsell step、隐藏 coupon 模块、修改每步文案、区分 B2B/B2C flow

**文件结构：**
```
checkout-flow/
├── manifest.json          # steps, sequence, modules
├── steps/
│   ├── cart.md
│   ├── shipping.md
│   ├── payment.md
│   └── confirmation.md
├── modules/
│   ├── coupon.json        # 可选模块，独立开关
│   └── upsell.json
├── ops.ts
└── CheckoutFlow.tsx
```

**Manifest 示例：**
```json
{
  "steps": {
    "cart":         { "file": "steps/cart.md",         "status": "visible", "required": true },
    "shipping":     { "file": "steps/shipping.md",     "status": "visible", "required": true },
    "payment":      { "file": "steps/payment.md",      "status": "visible", "required": true },
    "confirmation": { "file": "steps/confirmation.md", "status": "visible", "required": true }
  },
  "sequence": ["cart", "shipping", "payment", "confirmation"],
  "modules": {
    "coupon": { "file": "modules/coupon.json", "status": "hidden" },
    "upsell": { "file": "modules/upsell.json", "status": "visible" }
  }
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | step id 用 `"cart-review"`/`"payment"` 等语义名，每步的验证规则在 step json 里显式定义 | ✅ |
| 算法改 | `stepOrder` 只存 id，跳过或禁用一个步骤不影响其他步骤；validate 可检查必要步骤不被跳过 | ✅ |
| 模型读 | 改某个步骤的文案或验证规则只读那个 step json；结账流程配置与步骤内容分离 | ✅ |


**Claude Code Prompt：**
```
请实现一个 checkout flow，每步和每个可选模块可以独立控制。

要求：
1. 每个 step 的说明文案是 steps/ 下独立 markdown 文件
2. manifest.json 管理 steps 对象（id、file、status、required）、sequence 数组、以及 modules 对象
3. 可选模块（coupon、upsell 等）用 modules/ 下独立 json 文件，通过 status 开关控制
4. 每个 step 有稳定 string id，不用数组位置
5. CheckoutFlow.tsx 按 sequence 渲染 step，在合适位置渲染 status=visible 的 modules
6. 用户当前步骤状态存在 runtime state，不写回 manifest
7. 提供 moveStep(id, afterId)、hideModule(id)、showModule(id)、validateCheckoutFlow()
8. validateCheckoutFlow 检查：required step 不能被隐藏、sequence 引用的 id 都存在、module id 唯一
9. 完成后说明：要针对企业用户隐藏 coupon 模块，应该改哪个文件的哪个字段
```

---

## 13. AI Chat Prompt Presets `prompt-library`

**适合：** AI 助手配置页、系统提示词管理、角色预设库、产品内置 AI 功能

**未来最可能改什么：** 新增 preset、修改 system prompt、调整分类、隐藏实验 preset、回到某个 proposal

**文件结构：**
```
ai-chat/
├── manifest.json
├── presets/
│   ├── writing-coach.md      # frontmatter: id, title, category, status
│   ├── code-reviewer.md      # 正文是 system prompt
│   └── product-strategist.md
├── branches/
│   └── proposal-a.json       # 对话分支 metadata
└── ChatApp.tsx
```

**Manifest 示例：**
```
// presets/writing-coach.md:
---
id: writing-coach
title: 写作教练
category: writing
status: visible
---
你是一位专业的写作教练，专注于帮助用户...（system prompt 正文）

// manifest.json:
{
  "presetOrder": ["writing-coach", "code-reviewer", "product-strategist"],
  "categories": ["writing", "coding", "product"],
  "activePresetId": "writing-coach"
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | preset id 用 `"code-review"`/`"summarize"` 等语义名，categories 分组让人一目了然 | ✅ |
| 算法改 | `presets` 对象是 O(1) lookup，添加/隐藏 preset 不影响其他 preset 文件；category 是外键引用，validate 可检查完整性 | ✅ |
| 模型读 | 修改某个 preset 的提示词内容只读那个文件；调整分类顺序只读 manifest | ✅ |


**Claude Code Prompt：**
```
请实现一个带 prompt preset 的 AI chat app，preset 内容必须可独立编辑。

要求：
1. 每个 preset 是 presets/ 下独立 markdown 文件，frontmatter 包含 id、title、category、status，正文是完整 system prompt
2. manifest.json 管理 presetOrder、categories 枚举、activePresetId
3. 每个 preset 有稳定 string id（如 "writing-coach"），不用数组位置
4. 对话分支用 branches/ 下独立 json 文件（id、name、createdAt、description）
5. ChatApp.tsx 读取 activePresetId 对应的 md 文件内容作为 system prompt
6. status=hidden 的 preset 不显示在选择器，保留文件
7. 提供 validatePresets()：id 唯一、category 在枚举里、status 值合法
8. 实现分支切换：通过 branch id 恢复对应对话 metadata
9. 完成后说明：要修改"写作教练"的 system prompt，改哪个文件
```

---

## 14. Template Gallery `prompt-library`

**适合：** Prompt 模板库、设计系统 starter、项目脚手架、可复用内容块库

**未来最可能改什么：** 新增模板、修改模板内容、按 category 筛选、featured 模板排序、隐藏 draft 模板

**文件结构：**
```
template-gallery/
├── manifest.json
├── templates/
│   ├── landing-page-prompt.md      # frontmatter: id, title, category, status, featured
│   ├── pricing-page-prompt.md
│   └── onboarding-flow-prompt.md
├── categories.json
└── TemplateGallery.tsx
```

**Manifest 示例：**
```
// templates/landing-page-prompt.md:
---
id: landing-page-prompt
title: Landing Page 结构化 Prompt
category: marketing
status: published
featured: true
---
请实现一个 marketing landing page...（模板正文）

// manifest.json:
{
  "featuredOrder": ["landing-page-prompt", "pricing-page-prompt"],
  "defaultSort": "category"
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | template id 用语义 slug，category 分组清晰；每个模板的预览和实际内容在独立文件里 | ✅ |
| 算法改 | `templateOrder` 只存 id，隐藏模板不删除文件；category 是外键引用 | ✅ |
| 模型读 | 修改某个模板内容只读那个文件；调整推荐顺序只读 manifest | ✅ |


**Claude Code Prompt：**
```
请实现一个 template / prompt gallery，模板内容必须可独立编辑。

要求：
1. 每个模板是 templates/ 下独立 markdown 文件，frontmatter 包含 id、title、category、status、featured，正文是模板内容
2. categories.json 管理分类（id、name、order）
3. manifest.json 管理 featuredOrder 和 defaultSort 策略
4. 每个模板有稳定 string id，不用数组位置
5. status=draft 的模板不显示在默认列表，保留文件
6. TemplateGallery.tsx 支持按 category 筛选，featured 置顶
7. 提供复制功能：点击"复制"将模板正文写入剪贴板
8. 提供 validateTemplates()：id 唯一、category 在 categories.json 里存在
9. 完成后说明：要新增一个 FAQ 页模板，需要创建或修改哪些文件
```

---

## 15. Documentation Landing Page `content-section`

**适合：** 产品文档入口、开发者门户首页、API 文档导航页、技术文档分类页

**未来最可能改什么：** 调整 category 顺序、新增文档入口、隐藏未完成 category、修改 category 说明

**文件结构：**
```
docs-home/
├── manifest.json
├── categories/
│   ├── getting-started.md
│   ├── api-reference.md
│   └── guides.md
└── DocsHomePage.tsx
```

**Manifest 示例：**
```json
{
  "categories": {
    "getting-started": {
      "file": "categories/getting-started.md",
      "status": "visible",
      "links": ["quickstart", "installation", "first-project"]
    },
    "api-reference": {
      "file": "categories/api-reference.md",
      "status": "visible",
      "links": ["auth-api", "users-api", "webhooks-api"]
    },
    "guides": {
      "file": "categories/guides.md",
      "status": "draft",
      "links": []
    }
  },
  "categoryOrder": ["getting-started", "api-reference", "guides"]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | section id 用 `"quick-start"`/`"api-reference"` 等语义名，每个 section 的链接和描述在 md 文件里 | ✅ |
| 算法改 | `sequence` 只存 id，hide/show section 不影响其他 section；validate 检查所有引用路径存在 | ✅ |
| 模型读 | 改某个 section 的描述文案只读那个 md 文件；调整顺序只读 manifest | ✅ |


**Claude Code Prompt：**
```
请实现一个 docs landing page，为后续文档扩展设计结构。

要求：
1. 每个 category 的介绍文案是 categories/ 下独立 markdown 文件
2. manifest.json 管理 categories 对象（id、file、status、links 数组）和 categoryOrder
3. links 数组存储该 category 下的文档 id（用于导航和验证）
4. status=draft 的 category 不渲染，保留文件
5. DocsHomePage.tsx 按 categoryOrder 渲染对应 markdown 内容和链接
6. 提供 moveCategory(id, afterId)、hideCategory(id)、validateDocsHome()
7. validateDocsHome 检查：links 数组里的 doc id 是否指向实际存在的文档页面（路径检查）
8. 完成后说明：要新增一个"Integrations"分类，需要创建或修改哪些文件
```

---

## 16. Analytics Report Page `config-driven`

**适合：** 数据分析报告、运营周报、用户行为分析、KPI 看板报告

**未来最可能改什么：** 调整 section 顺序、替换某个 chart、修改指标解释文案、隐藏某个分析模块、生成不同版本报告

**文件结构：**
```
report/
├── manifest.json
├── sections/
│   ├── summary.md
│   ├── acquisition.json
│   ├── retention.json
│   └── conclusion.md
├── charts/
│   ├── acquisition-chart.json
│   └── retention-chart.json
└── ReportPage.tsx
```

**Manifest 示例：**
```json
{
  "sections": {
    "summary":     { "file": "sections/summary.md",     "type": "narrative", "status": "visible" },
    "acquisition": { "file": "sections/acquisition.json","type": "chart",     "status": "visible" },
    "retention":   { "file": "sections/retention.json", "type": "chart",     "status": "hidden"  },
    "conclusion":  { "file": "sections/conclusion.md",  "type": "narrative", "status": "visible" }
  },
  "sectionOrder": ["summary", "acquisition", "conclusion"]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | widget id 用 `"dau-trend"`/`"conversion-funnel"` 等语义名，数据源配置在 widget json 里，人可直接读懂 | ✅ |
| 算法改 | `widgetOrder` 只存 id，禁用 widget 不影响其他；layout 与 widget 定义分离，布局调整不需要改 widget 内容 | ✅ |
| 模型读 | 修改某个 chart 的配置只读那个 widget json；调整报告布局只读 layout/manifest | ✅ |


**Claude Code Prompt：**
```
请实现一个 analytics report page，报告内容和图表配置分离。

要求：
1. 叙述性 section（分析解读、摘要、结论）用独立 md 文件
2. 图表型 section 用独立 json 文件，包含 chart type、data source、config
3. manifest.json 管理 sections 对象（id、file、type、status）和 sectionOrder
4. 每个 section 有稳定 string id，不用数组位置
5. status=hidden 的 section 不渲染，保留文件（用于生成不同受众版本）
6. ReportPage.tsx 根据 section type 选择对应渲染组件（NarrativeBlock / ChartBlock）
7. 提供 moveSection(id, afterId)、hideSection(id)、validateReport()
8. validateReport 检查：id 唯一、文件存在、type 值合法（narrative/chart/table）
9. 完成后说明：分析师要修改"用户留存"的解读文字，改哪个文件
```

---

## 17. Component Gallery / Design System Docs `collection`

**适合：** 组件库文档、设计系统展示页、UI Kit 参考、内部 Design System 站点

**未来最可能改什么：** 新增组件文档、修改 usage example、调整展示顺序、隐藏未完成组件、给组件加 variant demo

**文件结构：**
```
design-system-docs/
├── manifest.json
├── components/
│   ├── button.mdx          # frontmatter: id, title, status, category
│   ├── card.mdx
│   └── modal.mdx
├── examples/
│   ├── button-basic.tsx
│   └── button-loading.tsx
└── DesignSystemPage.tsx
```

**Manifest 示例：**
```
// components/button.mdx:
---
id: button
title: Button
status: stable
category: actions
exampleRefs: [button-basic, button-loading]
---
Button 组件用于触发操作...（文档正文）

// manifest.json:
{
  "componentOrder": ["button", "card", "modal"],
  "categories": ["actions", "layout", "feedback"],
  "statusOptions": ["stable", "beta", "deprecated", "draft"]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | component id 用 `"button"`/`"modal"` 等语义名，category 分组与设计系统分类一致 | ✅ |
| 算法改 | `components` 对象是 O(1) lookup，新增组件只需添加文件和更新 manifest，不影响其他组件 | ✅ |
| 模型读 | 查看/修改某个组件的 API 文档只读那个文件；调整分类顺序只读 manifest | ✅ |


**Claude Code Prompt：**
```
请实现一个 design system docs page，组件文档可独立编辑。

要求：
1. 每个组件文档是 components/ 下独立 mdx 文件，frontmatter 包含 id、title、status、category、exampleRefs 数组
2. 每个 example 是 examples/ 下独立 tsx 文件，id 对应 frontmatter 里的 exampleRefs
3. manifest.json 管理 componentOrder、categories 枚举、statusOptions 枚举
4. status=draft 的组件不默认显示，status=deprecated 显示但标记警告
5. DesignSystemPage.tsx 按 manifest 渲染，支持按 category 筛选
6. 提供 validateDesignDocs()：exampleRefs 里的 id 对应的文件实际存在、category 在枚举里、id 唯一
7. 完成后说明：要给 Button 组件新增一个 disabled 状态的 example，需要创建或修改哪些文件
```

---

## 18. Email Template Builder `workflow`

**适合：** 营销邮件模板管理、事务性邮件设计、邮件 A/B 测试、邮件内容运营

**未来最可能改什么：** 修改某个 block 文案、调整 block 顺序、隐藏 promotional block、替换 CTA、生成不同版本

**文件结构：**
```
email-template/
├── manifest.json
├── blocks/
│   ├── header.md
│   ├── intro.md
│   ├── offer.md
│   └── footer.md
├── variables.json           # 可替换变量定义
└── EmailPreview.tsx
```

**Manifest 示例：**
```json
{
  "blocks": {
    "header": { "file": "blocks/header.md", "type": "header",  "status": "visible" },
    "intro":  { "file": "blocks/intro.md",  "type": "section", "status": "visible" },
    "offer":  { "file": "blocks/offer.md",  "type": "section", "status": "hidden"  },
    "footer": { "file": "blocks/footer.md", "type": "footer",  "status": "visible" }
  },
  "sequence": ["header", "intro", "footer"]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | block id 用 `"header"`/`"promo-banner"` 等语义名，每个 block 的文案在独立文件里 | ✅ |
| 算法改 | `sequence` 只存 id，swap/hide email block 不影响其他 block；validate 检查引用完整性 | ✅ |
| 模型读 | 改 header 文案只读 header 文件；调整邮件结构只读 manifest，无需加载所有 block 内容 | ✅ |


**Claude Code Prompt：**
```
请实现一个 email template builder，每个 block 可以独立编辑和控制。

要求：
1. 每个 email block 是 blocks/ 下独立 markdown 文件
2. manifest.json 管理 blocks 对象（id、file、type、status）和 sequence 数组
3. variables.json 定义可替换变量（如 {{firstName}}、{{productName}}），包含 id、label、defaultValue
4. sequence 只包含当前激活的 block，hidden block 保留文件但不进入 sequence
5. EmailPreview.tsx 按 sequence 渲染 block，替换变量占位符
6. 提供 moveBlock(id, afterId)、hideBlock(id)、showBlock(id)、validateEmailTemplate()
7. validateEmailTemplate 检查：id 唯一、文件存在、sequence 里的 id 都在 blocks 里
8. 提供预览功能，用 variables.json 的 defaultValue 填充变量
9. 完成后说明：运营要隐藏 offer block 生成一个无促销版本，改哪个文件
```

---

## 19. User Profile Page `config-driven`

**适合：** 用户个人主页、作者页、公开 profile、设计师作品集个人页

**未来最可能改什么：** 调整 section 顺序、隐藏某个 section、添加 editable fields、区分 public/private section、修改空状态文案

**文件结构：**
```
profile-page/
├── manifest.json
├── sections/
│   ├── bio.md
│   ├── activity.json
│   ├── projects.json
│   └── empty-states.md
└── ProfilePage.tsx
```

**Manifest 示例：**
```json
{
  "sections": {
    "bio":      { "file": "sections/bio.md",          "type": "narrative", "visibility": "public",  "status": "visible" },
    "projects": { "file": "sections/projects.json",   "type": "grid",      "visibility": "public",  "status": "visible" },
    "activity": { "file": "sections/activity.json",   "type": "feed",      "visibility": "private", "status": "hidden"  }
  },
  "sectionOrder": ["bio", "projects"]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | section id 用 `"bio"`/`"projects"`/`"experience"` 等语义名，哪些 section 对外可见由 status 字段控制 | ✅ |
| 算法改 | `sectionOrder` 只存 id，显示/隐藏某个 section 只改 status，不影响其他 section 的内容文件 | ✅ |
| 模型读 | 改 bio 内容只读 bio 文件；profile 配置与各 section 内容完全分离 | ✅ |


**Claude Code Prompt：**
```
请实现一个 user profile page，section 可独立控制和编辑。

要求：
1. 每个 section 根据内容类型选择文件格式：长文案用 md，结构化数据用 json
2. manifest.json 管理 sections 对象（id、file、type、visibility、status）和 sectionOrder
3. visibility 区分 public/private（private section 只有本人可见）
4. status=hidden 的 section 不渲染，保留文件
5. ProfilePage.tsx 按 sectionOrder 渲染，根据当前用户 vs 访客控制 private section 显示
6. empty-states.md 统一管理各 section 的空状态文案
7. 提供 moveSection(id, afterId)、toggleVisibility(id)、validateProfilePage()
8. validateProfilePage 检查：id 唯一、type 值合法、visibility 值合法
9. 完成后说明：要把 Projects section 调到 Bio 前面，改哪个文件的哪个字段
```

---

## 20. Admin List / Resource Management `config-driven`

**适合：** 后台用户列表、资源管理表格、内容审核页、数据管理 dashboard

**未来最可能改什么：** 调整表格列顺序、隐藏列、新增 row action、修改 filter、改 empty state 文案、给批量操作加新 action

**文件结构：**
```
admin-users/
├── manifest.json
├── columns.json             # 列定义
├── filters.json             # 筛选项
├── actions.json             # row actions + bulk actions
├── copy/
│   ├── empty-state.md
│   └── delete-confirmation.md
└── AdminUsersPage.tsx
```

**Manifest 示例：**
```json
{
  "resource": "users",
  "columnsFile": "columns.json",
  "filtersFile": "filters.json",
  "actionsFile": "actions.json"
}

// columns.json (excerpt):
[
  { "id": "name",       "label": "姓名",   "visible": true,  "sortable": true,  "width": "200px" },
  { "id": "email",      "label": "邮箱",   "visible": true,  "sortable": true,  "width": "240px" },
  { "id": "created-at", "label": "注册时间","visible": true,  "sortable": true,  "width": "160px" },
  { "id": "last-login", "label": "最近登录","visible": false, "sortable": true,  "width": "160px" }
]
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | column id 用 `"email"`/`"created-at"` 等语义名，filter id 用 `"status-filter"` 等语义名，一目了然 | ✅ |
| 算法改 | columns/filters 对象各自是 O(1) lookup，隐藏/显示列不影响数据；`columnOrder` 只存 id | ✅ |
| 模型读 | 调整某列的显示配置只读 columns 配置；添加新过滤器只改 filters 配置，无需读整个列表配置 | ✅ |


**Claude Code Prompt：**
```
请实现一个 admin resource management page，列、筛选、操作配置分离。

要求：
1. columns.json 管理所有列（id、label、visible、sortable、width）
2. filters.json 管理筛选项（id、label、type、options）
3. actions.json 管理 row actions 和 bulk actions（id、label、icon、confirmRequired）
4. 长文案（empty state、确认对话框文字）放在 copy/ 下独立 markdown 文件
5. 每个配置项有稳定 string id，不用数组位置
6. AdminUsersPage.tsx 读取这些配置渲染表格
7. 提供 moveColumn(id, afterId)、hideColumn(id)、showColumn(id)、validateAdminPage()
8. validateAdminPage 检查：column/filter/action id 全局唯一、confirmRequired 的 action 在 copy/ 里有对应确认文案文件
9. 完成后说明：要新增一个"封禁用户"的 row action，需要修改哪些文件
```

---

## 21. Workflow Builder `config-driven`

**适合：** 自动化流程设计器、Trigger-Action 配置、No-code 工作流、Agent 任务编排

**未来最可能改什么：** 新增 node、修改 trigger/action 配置、隐藏 disabled node、校验节点连接、让 agent 精确修改某个 step

**文件结构：**
```
workflow-builder/
├── manifest.json
├── nodes/
│   ├── trigger-new-lead.json
│   ├── action-send-email.json
│   └── condition-has-budget.json
├── edges.json               # 节点连接关系
├── nodeRegistry.ts          # type → component 映射
├── ops.ts
└── WorkflowBuilder.tsx
```

**Manifest 示例：**
```json
{
  "workflowId": "lead-nurture",
  "name": "潜客培育流程",
  "status": "active"
}

// nodes/action-send-email.json:
{
  "id": "action-send-email",
  "type": "action",
  "label": "发送邮件",
  "status": "enabled",
  "config": { "templateId": "welcome-email", "delay": "1d" }
}

// edges.json:
[
  { "id": "e1", "source": "trigger-new-lead", "target": "condition-has-budget" },
  { "id": "e2", "source": "condition-has-budget", "target": "action-send-email" }
]
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | node id 用 `"trigger-webhook"`/`"filter-condition"` 等语义名，edge 以 sourceId/targetId 引用 node id 而非位置 | ✅ |
| 算法改 | `nodes` 对象是 O(1) lookup，添加/删除节点只更新 nodes 和相关 edges；节点位置和连线关系分离 | ✅ |
| 模型读 | 修改某个节点的配置只读那个 node 文件；检查工作流连接关系只读 edges 配置 | ✅ |


**Claude Code Prompt：**
```
请实现一个 workflow builder，每个节点和连接关系可独立管理。

要求：
1. 每个 node 是 nodes/ 下独立 json 文件，包含 id、type、label、status、config 对象
2. edges.json 管理所有连接（id、source node id、target node id）
3. manifest.json 管理 workflow 元数据（id、name、status）
4. nodeRegistry.ts 根据 node.type 映射到对应的渲染和执行组件
5. node status 支持 enabled / disabled / draft
6. WorkflowBuilder.tsx 读取所有 node 文件和 edges.json 渲染流程图
7. 提供 addNode(node)、updateNodeConfig(id, config)、disableNode(id)、validateWorkflow()
8. validateWorkflow 检查：node id 唯一、edges 引用的 source/target id 都存在、type 在 registry 里
9. 完成后说明：要把"发送邮件"的模板从 welcome-email 改成 follow-up-email，改哪个文件
```

---

## 22. Changelog / Release Notes `collection`

**适合：** 产品更新日志、版本发布说明、What's New 页面、API 变更记录

**未来最可能改什么：** 新增 release、修改某个 release note、按 version/tag 筛选、隐藏 draft release

**文件结构：**
```
changelog/
├── manifest.json
├── releases/
│   ├── 2026-06-12.mdx      # frontmatter: id, date, version, status, tags
│   ├── 2026-05-15.mdx
│   └── 2026-05-01.mdx
└── ChangelogPage.tsx
```

**Manifest 示例：**
```
// releases/2026-06-12.mdx:
---
id: release-2026-06-12
date: 2026-06-12
version: 2.1.0
status: published
tags: [feature, improvement]
breaking: false
---
## 新增功能
- 支持 manifest.json 结构化管理...（正文）

// manifest.json:
{
  "defaultSort": "date-desc",
  "tagOptions": ["feature", "fix", "improvement", "breaking", "deprecation"]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | entry id 用 `"v2-1-0"`/`"2026-06-hotfix"` 等语义名，tags 字段标记变更类型，直观可读 | ✅ |
| 算法改 | `entries` 对象是 O(1) lookup，`entryOrder` 控制展示顺序；pin/unpin 一个 entry 不影响其他 entry | ✅ |
| 模型读 | 修改某个版本的发布说明只读那个文件；调整置顶顺序只读 manifest | ✅ |


**Claude Code Prompt：**
```
请实现一个 changelog page，每个 release 可独立维护。

要求：
1. 每个 release 是 releases/ 下独立 mdx 文件，frontmatter 包含 id、date、version、status、tags、breaking
2. manifest.json 管理 defaultSort 策略和 tagOptions 枚举
3. 每个 release 有稳定 string id（格式如 "release-2026-06-12"），不用数组位置
4. status=draft 的 release 不显示，保留文件
5. ChangelogPage.tsx 读取所有 release frontmatter，按 defaultSort 排序，支持按 tag 筛选
6. breaking=true 的 release 显示醒目标记
7. 提供 validateChangelog()：id 唯一、date 格式合法、tags 都在 tagOptions 枚举里
8. 完成后说明：要发布一个新版本 release note，需要创建或修改哪些文件
```

---

## 23. Course / Lesson Page `workflow`

**适合：** 在线课程、教程序列、分步骤学习路径、内部培训材料

**未来最可能改什么：** 调整 lesson 顺序、新增 module、隐藏 draft lesson、修改 lesson 内容、让 teacher 直接编辑

**文件结构：**
```
course/
├── manifest.json
├── modules/
│   ├── intro.json            # 引用 lesson ids
│   └── advanced.json
├── lessons/
│   ├── what-is-ai.mdx       # frontmatter: id, title, module, status, duration
│   ├── prompt-basics.mdx
│   └── agent-workflows.mdx
├── quizzes/
│   └── prompt-basics.json   # 通过 lesson id 关联
└── CoursePage.tsx
```

**Manifest 示例：**
```
// lessons/prompt-basics.mdx:
---
id: prompt-basics
title: Prompt 基础
module: intro
status: published
duration: "15min"
quizRef: prompt-basics-quiz
---
课程正文内容...

// modules/intro.json:
{
  "id": "intro",
  "title": "入门模块",
  "lessonOrder": ["what-is-ai", "prompt-basics"]
}

// manifest.json:
{ "moduleOrder": ["intro", "advanced"] }
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | module id 用 `"intro"`/`"advanced"` 等语义名，lesson id 用 `"what-is-x"`/`"hands-on"` 等语义名，层级结构直观 | ✅ |
| 算法改 | module 和 lesson 各有独立 id，移动 lesson 到另一个 module 只需改 module json 的 lessonOrder，不移动内容文件；validate 检查 lesson id 全局唯一 | ✅ |
| 模型读 | 修改某个 lesson 内容只读那个文件；调整课程结构只读 manifest + module json，无需加载所有课程内容 | ✅ |


**Claude Code Prompt：**
```
请实现一个 course / lesson page，课程内容可持续维护。

要求：
1. 每个 lesson 是 lessons/ 下独立 mdx 文件，frontmatter 包含 id、title、module、status、duration、quizRef（可选）
2. 每个 module 是 modules/ 下独立 json 文件，包含 id、title、lessonOrder 数组
3. quiz 是 quizzes/ 下独立 json 文件，通过 lesson frontmatter 的 quizRef 关联
4. manifest.json 管理 moduleOrder 数组
5. status=draft 的 lesson 不对学员显示，保留文件
6. CoursePage.tsx 按 moduleOrder 渲染 module，按 lessonOrder 渲染 lesson
7. 提供 moveLesson(id, moduleId, afterId)、hideLesson(id)、validateCourse()
8. validateCourse 检查：lesson id 全局唯一、module 引用的 lesson id 存在、quizRef 引用的文件存在
9. 完成后说明：老师要修改"Prompt 基础"课的内容，改哪个文件
```

---

## 24. Comparison / Competitive Matrix `config-driven`

**适合：** 竞品功能对比、方案选型页、SaaS vs 竞品表格、产品差异化展示

**未来最可能改什么：** 新增 competitor、修改 feature row、调整分组、隐藏敏感 row、改单元格注释、生成不同受众版本

**文件结构：**
```
comparison/
├── manifest.json
├── competitors.json          # 竞品定义
├── feature-groups/
│   ├── collaboration.json
│   ├── security.json
│   └── pricing.json
├── notes/
│   └── security-sso.md      # 长注释，通过 row id 引用
└── ComparisonPage.tsx
```

**Manifest 示例：**
```json
{
  "groupOrder": ["collaboration", "security", "pricing"],
  "visibleCompetitors": ["us", "competitor-a", "competitor-b"]
}

// competitors.json:
[
  { "id": "us",           "name": "我们",       "status": "visible", "highlighted": true },
  { "id": "competitor-a", "name": "竞品 A",     "status": "visible", "highlighted": false },
  { "id": "competitor-b", "name": "竞品 B（旧）","status": "hidden",  "highlighted": false }
]

// feature-groups/security.json (excerpt):
{
  "id": "security",
  "title": "安全",
  "rows": [
    {
      "id": "sso",
      "label": "单点登录（SSO）",
      "status": "visible",
      "noteRef": "security-sso",
      "values": { "us": "✓", "competitor-a": "Enterprise only", "competitor-b": "✗" }
    }
  ]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | product id 用 `"our-product"`/`"competitor-a"` 等语义名，feature id 用 `"ai-editing"`/`"collaboration"` 等语义名，矩阵结构清晰 | ✅ |
| 算法改 | `productOrder` 和 `featureOrder` 分别控制列和行的顺序，两个维度互不干扰；添加新产品列只需新建文件 + 更新 manifest | ✅ |
| 模型读 | 更新某个产品的数据只读那个 product json；调整功能行顺序只读 manifest 的 featureOrder | ✅ |


**Claude Code Prompt：**
```
请实现一个 competitive comparison page，竞品和功能行可独立管理。

要求：
1. competitors.json 管理所有竞品（id、name、status、highlighted），highlighted 表示高亮显示我方产品
2. 每个 feature group 是 feature-groups/ 下独立 json 文件，包含 id、title、rows 数组
3. 每个 row 包含 id、label、status、noteRef（可选）、values 对象（key 是 competitor id）
4. 长注释放在 notes/ 下独立 markdown 文件，row 通过 noteRef 引用
5. manifest.json 管理 groupOrder 和 visibleCompetitors 数组
6. status=hidden 的 competitor 和 row 不渲染，保留文件
7. ComparisonPage.tsx 只渲染 visibleCompetitors 里的列
8. 提供 validateComparison()：row values 的 competitor key 都在 competitors.json 里存在、noteRef 引用的文件存在、id 唯一
9. 完成后说明：要隐藏"竞品 B（旧）"这一列，改哪个文件的哪个字段
```

---

## 25. FAQ Page / Section `config-driven`

**适合：** 独立 FAQ 页、嵌入 landing page 的 FAQ section、按 topic 分组的常见问题

**未来最可能改什么：** 新增问题、调整问题顺序、按 topic 分组、隐藏过期问题、批量修改某个 topic 的文案

**文件结构：**
```
faq/
├── manifest.json
├── topics/
│   ├── billing.json
│   ├── account.json
│   └── security.json
└── FAQSection.tsx
```

**Manifest 示例：**
```json
{ "topicOrder": ["billing", "account", "security"] }

// topics/billing.json:
{
  "id": "billing",
  "title": "计费与订阅",
  "items": [
    {
      "id": "change-plan",
      "question": "我可以随时切换套餐吗？",
      "answer": "是的，你可以在账户设置里随时升级或降级套餐...",
      "status": "visible"
    },
    {
      "id": "refund-policy",
      "question": "退款政策是什么？",
      "answer": "购买后 14 天内可申请全额退款...",
      "status": "visible"
    }
  ]
}
```

**三维评估：**

| 维度 | 设计选择 | 评分 |
|------|---------|------|
| 人亲自改 | topic id 用 `"billing"`/`"security"` 等语义名，item id 用 `"refund-policy"`/`"how-to-cancel"` 等语义名，直接打开对应 topic 文件修改 | ✅ |
| 算法改 | `topicOrder` 控制 topic 顺序，每个 topic 内部有 `itemOrder`，两层结构各自独立；validate 检查 item id 在所有 topic 中全局唯一 | ✅ |
| 模型读 | 修改某个问题的答案只读那个 topic 文件；隐藏某个问题只改该 topic json 里的 item status，无需读其他 topic | ✅ |


**Claude Code Prompt：**
```
请实现一个 FAQ section，问题按 topic 组织，方便后续独立维护。

要求：
1. 每个 topic 是 topics/ 下独立 json 文件，包含 id、title、items 数组
2. 每个 item 包含 id、question、answer、status 字段
3. manifest.json 管理 topicOrder 数组
4. 每个 item 有稳定 string id（如 "change-plan"），不用数组 index
5. status=hidden 的 item 不渲染，保留在 json 文件里（用于过期但不想删除的问题）
6. FAQSection.tsx 读取 topic 文件渲染，支持展开/收起动效
7. 提供 moveFAQItem(topicId, itemId, afterItemId)、hideFAQItem(topicId, itemId)、validateFAQ()
8. validateFAQ 检查：所有 item id 在全局唯一（跨 topic 检查）、status 值合法
9. 完成后说明：要隐藏"计费"topic 下一个过期的退款问题，改哪个文件的哪个字段
```

---

## 重构现有项目 Prompt

如果已有项目想迁移到 agent-editable 结构，使用以下 prompt：

```
请先不要新增功能。请把当前页面重构成方便 agent 和人持续编辑的文件结构。

步骤：
1. 找出页面里所有可独立编辑的 section / item / step / widget
2. 给每个对象分配稳定 string id（用语义化名称，如 "hero"、"faq"，不用 "item-1"）
3. 把长文案拆到 md/mdx 文件（标题、副标题、正文内容）
4. 把结构化配置拆到 json 文件（价格、功能列表、选项等）
5. 创建 manifest.json 管理顺序、状态、文件引用
6. 修改渲染组件，从 manifest 读取并渲染，移除所有硬编码内容
7. 添加 validate 函数，检查 manifest 里所有引用的文件存在、id 无重复
8. 保持 UI 视觉效果尽量不变（这是重构，不是重设计）
9. 最后告诉我：每类未来修改应该改哪个文件（用一个简短的"修改指南"表格）
```
