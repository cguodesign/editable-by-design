# Editable Artifact Patterns

用 AI 建产品时,artifact 背后的五种结构形状——以及让每种在第一次生成*之后*仍然可编辑(对你、也对你的 agent)的数据模型。

这是随笔《[约定数据结构](./DATA_STRUCTURE_AS_PROTOCOL.md)》的配套 gallery。随笔讲了一个故事——一套 slide 因为把「顺序」和「内容」拆开而始终可编辑。这份 gallery 把它推广开:每一个 AI 生成之后还要持续编辑的 artifact 都有一个*形状*,而形状只有屈指可数的几种。

---

## Design Philosophy

当前的 AI 工具过度优化了第一次生成。魔法在第一屏,痛苦在第二次编辑、第三次、以及交接。这份痛苦几乎从来不是模型不够聪明,而是工具吐出了一个无法被持续编辑的结构。

一个 artifact 能不能撑过编辑,取决于它的**数据模型**;而数据模型可以归为五种**结构原型**。每一种由*什么承载了语义*来定义——并且当你把 identity 编码成 position 时,每一种都以特定方式崩坏。

| 原型 | 语义在于… | manifest 形态 | 崩坏于 |
|------|-----------|---------------|--------|
| **Sequence 序列** | 线性顺序 | 有序的 id 数组 | `position` 即 identity → 级联漂移 |
| **Tree 树** | 嵌套 / 归属 | node → parent、有序 children | path 字符串即 identity → 移动一个分支,所有子孙地址断裂 |
| **Graph 图** | 单元间的引用 | nodes + 按 id 的 edges | edge 用下标 → 插一个节点就连错 |
| **Grid 网格** | 二维寻址 | rowIds × colIds | cell 是 `(行号, 列号)` → 插一列,数据错位 |
| **Registry 注册表** | 跨文件被引用的名字 | `{ name: value }` | 引用值而非名字 → 全局替换脆断 |

五种之下是同一套随笔描述的协议。一个结构必须回答四个问题,而好的结构是用*结构本身*回答,而不是指望 agent 记住:

- **改哪(where)**——内容隔离到文件,模型只读它要改的那一个。
- **怎么改(how)**——约定好的操作词汇(`move`、`hide`、`connect`、`rename`…)。
- **怎么引用(reference)**——稳定的 string id,引用跨步骤永不漂移。
- **怎么验证(verify)**——一个 `validate()` 强制引用完整性,即文件系统的外键。

而每个结构同时服务三类读者:

| 维度 | 服务谁 | 目标 | 数据库对应 |
|------|--------|------|-----------|
| **人亲自改** | 手动编辑文件的人 | 打开就看懂 | `user_seen_id`——语义字符串 |
| **算法改** | 执行操作的 agent | O(N) 查找、O(1) 操作、无级联 | `primary_key`——稳定、永不变 |
| **模型读** | 解析状态的 LLM | 只读要改的那个文件 | `file_path`——内容隔离 |

下面的例子是**产品类型**,不是控件——那种你会用 AI coding agent 去建、然后维护多年的东西。每种形状四个,第一个(★)做得最深。挑一个和你 artifact 匹配的形状;prompt 和 manifest 可直接复制。

---

## Quick Reference

| 原型 | 语义在于 | 核心 manifest | 产品类型 |
|------|----------|---------------|----------|
| **Sequence 序列** | 线性顺序 | 有序 id | slide maker ★ · 视频编辑器 · form builder · newsletter builder |
| **Tree 树** | 嵌套 | 节点 + parent + children | doc app ★ · 建站 builder · wiki · 文件管理器 |
| **Graph 图** | 引用 | 节点 + 按 id 的 edges | automation builder ★ · 白板 · 数据管道 · agent 编排器 |
| **Grid 网格** | 二维寻址 | rowIds × colIds | project tracker ★ · 表格 · CRM · BI dashboard |
| **Registry 注册表** | 跨文件被引用的名字 | `{ name: value }` | design tokens ★ · 本地化 · feature flags · 模板库 |

---

## 1. Slide Maker `sequence`

*产品类型:slide maker · timeline 编辑器 · form builder。原型 ① Sequence。*

### ① 这个 pattern 是什么

你在用 AI 建一个 **slide-making 产品**——一个 deck 工具,而不是一份 deck。产品的全部职责,是让人和他们的 agent *永远地*创建、重排、隐藏、改版 slide。这个产品的输出能不能撑过第十次编辑,取决于一个决定:**一份 deck 背后的数据模型。**

那个模型是一个 **Sequence**——独立的 slide 单元,加一个掌管顺序、并与内容分离的 manifest。做对了,你之后加的每个功能(拖拽重排、演讲者模式、版本历史、"AI 帮我精简这份 deck")都是薄薄一层;做错了——`position` 兼作 identity——再多 UI 打磨也救不回来(随笔 §VI)。

同样的产品形状,别的域:**视频编辑器**(时间线上的片段)、**form builder**(有序的问题)、**newsletter builder**(堆叠的内容块)。都是 Sequence 产品。

**适合(产品类型):**
- Slide / deck 制作工具
- Timeline 编辑器——视频、音频、动画
- 有序步骤 builder——表单、wizard、邮件块

*甜点区提示:* 随笔的 Scenario B——20–100 个单元、agent 作为主要编辑者的 deck。10 页以内一个文件就够;manifest 是在产品用户开始规模化编辑时才回本(§VII)。

### ② 产品要持续支撑什么

你的用户——和他们的 agent——在每份 deck 的整个生命里会不断发起的操作:

- "重排——把 *social-proof* 移到 *pricing* 前面。"
- "对客户版隐藏 *Q3 数字* 那页——别删。"
- "在 *problem* 后插一页 *竞品分析*,然后重新生成 agenda。"
- "把这份 deck fork 成一个 5 分钟的 *投资人* 版本。"

每一个都必须便宜、不级联——无论是人在拖拽,还是 agent 在调工具。

### ③ 用我们结构的效果

每个操作都变成"只改 manifest / 只改一个文件"。右列是随笔开篇那个形状——一个 `position` 即 identity 的大 JSON 数组:

| 产品操作 | Sequence 模型 | 朴素 `[{position, content}]` |
|---|---|---|
| 重排一页 | 在 `order.json` 里重排 id——不打开任何内容文件 | 重写数组;后面每个 `position` 都移位 |
| "把 3 移到 7 前,再删 6" | 两个独立的 id 操作,各自自洽 | 第一步后,原 #7 变 #6——第二步删错页 |
| 隐藏一页 | 设 `status: "hidden"`——文件还在 | 删了才不显示;分不清藏和删 |
| 插入一页 | 加一条 `{id, file}` | 后面全部重编号;外部引用断 |
| 改某页文案 | 只开那一个 `.md`(agent 读 ~20 行) | 把整份 deck 载进上下文才能定位 |

拖拽重排 UI、版本历史、"AI 帮我重排"——全是这之上的薄薄一层,*前提是*模型对。模型不对,上面加任何功能都救不了。

### ④ 我们的 prompt

让 Claude Code 建 deck 的可编辑内核——不是一份一次性的 deck:

```
为一个 slide-making 产品搭建数据层，让一份 deck 在其整个生命里对用户和 AI agent 都保持可编辑。

要求：
1. 一份 deck 是一个文件夹：每页是 content/slides/ 下的独立 markdown 文件（如 01-title.md）。
2. order.json 掌管顺序：一个 { id, file, status } 的数组——id 是稳定语义字符串（"agenda"），
   绝不是 position 或文件名里的编号。
3. status 为 visible | hidden；hidden 的页保留文件和元数据，只是不渲染——隐藏不是删除。
4. 渲染器读 order.json 按顺序渲染；不硬编码任何顺序或内容，这样以后加拖拽重排 UI 无需动模型。
5. 提供 ops.ts：moveAfter(id, afterId)、swap(idA, idB)、hide(id)、show(id)、
   insert(id, file, afterId)——UI 和 agent 都调用的词汇。
6. 提供 validate()：每个 id 唯一；每个 file 存在;操作引用的每个 afterId 都在 manifest 里。
7. 完成后说明：重排改哪个文件；改某页改哪个文件。
```

### ⑤ 我们的 structure

```
deck/
├── order.json
├── content/slides/
│   ├── 01-title.md
│   ├── 02-problem.md
│   ├── 03-agenda.md
│   └── 04-timeline.md
├── ops.ts
└── Deck.tsx
```

### ⑥ 我们的 manifest

`order.json` 只存顺序和状态——从不存 slide 内容:

```json
[
  { "id": "title",    "file": "content/slides/01-title.md",    "status": "visible" },
  { "id": "problem",  "file": "content/slides/02-problem.md",  "status": "visible" },
  { "id": "agenda",   "file": "content/slides/03-agenda.md",   "status": "visible" },
  { "id": "timeline", "file": "content/slides/04-timeline.md", "status": "hidden"  }
]
```

文件名里的编号(`01-`、`04-`)是历史遗留;`id` 是独立分配的,所以重排从不重命名文件——外部引用(评论、链接、agent 说的"那页 agenda")也永不漂移。

### ⑦ 你的 agent 怎么做 eval

把三件检查交给你的 agent——别信我们说产品输出可编辑。

**1. 跑 `validate()`** —— 文件系统的外键:id 唯一、每个 `file` 存在、操作引用的每个 `afterId` 在 manifest 里能解析。

**2. 三问探针** —— 正确的模型答案是 *manifest / 一个文件 / 不*:
- 重排,会改任何 **slide 内容** 文件吗?(正确答案:不——只改 `order.json`。)
- 改某一页,改哪 **一个** 文件?
- "把 3 移到 7 前,再删 6" 之后,第二步还打在你想删的那页上吗?(正确答案:是——id 不漂移。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))—— 用上面的 prompt 生成一次数据层,再用朴素的"给我做个 slide maker"生成一次,对比。

---

## 2. Video Editor `sequence`

*产品类型:视频编辑器 · 音频 / 播客编辑器 · 动画 timeline。原型 ① Sequence。*

### ① 这个 pattern 是什么

你在建一个**视频编辑产品**——时间线上排列的片段。和 slide maker 一样,语义是**顺序**:片段的排列*就是*成片。这是一个 **Sequence**——每个片段是一个独立的素材引用加它的 trim,一个 edit-decision list(剪辑决策表)掌管顺序,与媒体分离。做对了,"ripple 删除一个片段"、"重排镜头"、"静音一条轨"都是只动时间线的编辑。做错了——片段按它在时间线上的位置键控——修剪片段 3 就会移动后面每一个时间码。

**适合(产品类型):**
- 视频编辑器
- 音频 / 播客编辑器
- 动画 timeline 与 DAW

*甜点区提示:* 超过寥寥几个片段、跨多次会话修改的时间线;媒体文件很大,把"剪辑"和"素材"隔开正是让编辑便宜的原因。

### ② 产品要持续支撑什么

- "重排这些镜头。"
- "ripple 删掉这个片段——把缝合上。"
- "先把 B-roll 轨静音,别删。"
- "把开场片段换成重渲染的版本。"

### ③ 用我们结构的效果

| 产品操作 | EDL 模型 | 朴素(片段 = 时间线位置) |
|---|---|---|
| 重排镜头 | 在 `edl.json` 里重排 id | 重写;后面每个时间码移位 |
| ripple 删除片段 | 删一个 id;其余各自独立 | 重算后面每一个起始时间 |
| 静音 / 隐藏片段 | `status: "muted"`——素材还在 | 删了才静音;丢掉这条素材 |
| 替换片段媒体 | 把 id 指向新的素材文件 | 按位置重定位;可能命中错的片段 |

### ④ 我们的 prompt

```
为一个视频编辑产品搭建数据层，让一条时间线在其整个生命里对用户和 AI agent 都保持可编辑。

要求：
1. 每个片段是 clips/ 下的独立文件（如 c01.json），存 { src, in, out }。
2. edl.json 掌管剪辑：一个 { id, clip, track, status } 的数组——id 是稳定字符串，
   绝不是片段的位置或起始时间。
3. status 为 active | muted；静音保留片段和它的素材。
4. 播放器读 edl.json，按轨按顺序排片段；时间码是算出来的，从不存在片段上。
5. 提供 ops.ts：moveAfter(id, afterId)、rippleDelete(id)、mute(id)、unmute(id)、
   replaceMedia(id, src)。
6. 提供 validate()：id 唯一；每个片段文件存在;每条被引用的轨都已定义。
7. 完成后说明：重排镜头改哪个文件；重新修剪一个片段改哪个文件。
```

### ⑤ 我们的 structure

```
project/
├── edl.json
├── clips/
│   ├── c01.json
│   ├── c02.json
│   └── c03.json
└── Timeline.tsx
```

### ⑥ 我们的 manifest

`edl.json` 存剪辑;媒体在片段文件里:

```json
[
  { "id": "intro",   "clip": "clips/c01.json", "track": "v1", "status": "active" },
  { "id": "demo",    "clip": "clips/c02.json", "track": "v1", "status": "active" },
  { "id": "b-roll",  "clip": "clips/c03.json", "track": "v2", "status": "muted"  }
]
```

重排 `intro` 和 `demo`,没有一个时间码需要更新——播放器从顺序里重算它们。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— id 唯一、每个片段文件存在、每条轨已定义。

**2. 三问探针** —— *manifest / 不 / 不*:
- 重排镜头,会改任何 **媒体** 文件吗?(正确答案:不——只改 `edl.json`。)
- ripple 删除片段,要手动重算后面的起始时间吗?(正确答案:不。)
- 重排之后,其他片段的 id 还指向对的素材吗?(正确答案:是。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个视频时间线编辑器"。

---

## 3. Form Builder `sequence`

*产品类型:form builder · 问卷工具 · quiz maker。原型 ① Sequence。*

### ① 这个 pattern 是什么

你在建一个**表单产品**——一组有序的问题,有时带分支。顺序就是流程。这是一个 **Sequence**——每个字段是独立单元,一个 manifest 掌管问题顺序和可见性。让 identity 不容妥协的关键在于:**存下来的答卷引用字段**。做对了,"重排问题"、"插入一个字段"、"某个前置答案为 X 时才显示某题"都是 manifest 编辑,老答卷仍然对得上。做错了——字段按下标寻址——插入第 2 题就会让每一份存下来的答卷错位,并断掉每个"第 4 题的答案"引用。

**适合(产品类型):**
- Form & 问卷 builder
- Quiz maker
- Onboarding wizard 与申请流程

*甜点区提示:* 会增长、会分支、会长期收集答卷的表单;按字段 id 键控的答卷能撑过每一次重排。

### ② 产品要持续支撑什么

- "重排这些问题。"
- "在 *plan* 前插一个 *email* 字段。"
- "只在 *role* 为 *manager* 时显示 *company size*。"
- "把 *phone* 设为必填。"

### ③ 用我们结构的效果

| 产品操作 | Sequence 模型 | 朴素(字段 = 下标) |
|---|---|---|
| 重排问题 | 在 `form.json` 里重排 id | 每份答卷的字段下标错位 |
| 插入字段 | 加一条 `{id, file}` | 重编号;断掉每个"第 4 题的答案"引用 |
| 条件可见 | `visibleWhen` 引用字段 **id** | 位置算式,下次重排就烂 |
| 重命名字段标签 | 改标签;id 和答卷不动 | 若标签即 identity,答卷变孤儿 |

### ④ 我们的 prompt

```
为一个表单 / 问卷产品搭建数据层，让表单对用户和 AI agent 都保持可编辑——且老答卷始终有效。

要求：
1. 每个字段是 fields/ 下的独立文件（如 email.md），带它的类型和文案。
2. form.json 掌管顺序和规则：一个 { id, file, required, visibleWhen } 的数组——id 是稳定字符串；
   visibleWhen 按 id 引用另一个字段，绝不按位置。
3. 存下来的答卷按字段 id 键控，绝不按题号。
4. 渲染器读 form.json；不硬编码任何顺序或条件。
5. 提供 ops.ts：reorder(orderedIds)、insert(id, file, afterId)、setRequired(id, bool)、
   setCondition(id, whenFieldId, equals)。
6. 提供 validate()：id 唯一；每个 visibleWhen 的字段 id 存在；每个文件存在。
7. 完成后说明：插入一题时存下来的答卷会不会重映射；重命名标签什么保持稳定。
```

### ⑤ 我们的 structure

```
form/
├── form.json
├── fields/
│   ├── email.md
│   ├── role.md
│   └── company-size.md
└── Form.tsx
```

### ⑥ 我们的 manifest

`form.json` 掌管顺序和条件;答卷用同样的 id 键控:

```json
[
  { "id": "email", "file": "fields/email.md", "required": true },
  { "id": "role",  "file": "fields/role.md",  "required": true },
  { "id": "company-size", "file": "fields/company-size.md",
    "visibleWhen": { "field": "role", "equals": "manager" } }
]
```

`company-size` 依据 id 为 `role` 的字段的答案来显示——重排表单,条件依然成立,因为它命名的是一个字段,而不是一个槽位。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— id 唯一、每个 `visibleWhen.field` 存在、每个文件存在。

**2. 三问探针** —— *不 / id / 不*:
- 中间插一个字段——存下来的答卷会重映射吗?(正确答案:不——按 id 键控。)
- 一个条件引用什么——位置还是 id?(正确答案:id。)
- 重命名字段标签——过去的答卷会断吗?(正确答案:不。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个 form builder"。

---

## 4. Newsletter Builder `sequence`

*产品类型:newsletter builder · 事务邮件设计器 · drip campaign 编辑器。原型 ① Sequence。*

### ① 这个 pattern 是什么

你在建一个**邮件产品**——按顺序堆叠的内容块(页眉、文章、CTA、页脚)。这是一个 **Sequence**——每个块是独立单元,一个 manifest 掌管块顺序和开关。做对了,"重排块"、"对 B 段隐藏 promo"、"换 CTA"都是 manifest 编辑,一个模板可跨多次发送复用。做错了——所有块内联进一个 HTML blob——移动 CTA 就得在大文件里做手术,每个变体都是你手工维护的分叉。

**适合(产品类型):**
- Newsletter builder
- 事务邮件设计器
- Drip campaign 与落地区块编辑器

*甜点区提示:* 跨发送和分段被复用、被改版的模板;块复用就是回报。

### ② 产品要持续支撑什么

- "把 *CTA* 移到 *文章* 上方。"
- "对老客户分段隐藏 *promo* 块。"
- "换 CTA 的文案和链接。"
- "把这个模板复制成 *webinar* 变体。"

### ③ 用我们结构的效果

| 产品操作 | Sequence 模型 | 朴素(一个 HTML blob) |
|---|---|---|
| 重排块 | 在 `email.json` 里重排 id | 在大文件里剪切粘贴,易出错 |
| 对某分段隐藏块 | `status: "hidden"`——块还在 | 删掉标记;别的发送也丢了它 |
| 换 CTA | 只改那一个块文件 | 在 blob 里查找替换 |
| Fork 变体 | 复制 manifest,复用块文件 | 复制整份 HTML,现在两份要维护 |

### ④ 我们的 prompt

```
为一个 newsletter / 邮件产品搭建数据层，让模板在多次发送里对用户和 AI agent 都保持可编辑、可复用。

要求：
1. 每个块是 blocks/ 下的独立文件（如 header.md、cta.md）。
2. email.json 掌管布局：一个 { id, file, status } 的数组——id 是稳定字符串。
3. status 为 visible | hidden；为某个变体隐藏一个块保留文件。
4. 渲染器把块按顺序拼成最终邮件；不内联任何块内容。
5. 提供 ops.ts：reorder(orderedIds)、hide(id)、show(id)、swap(idA, idB)。
6. 提供 validate()：id 唯一；每个块文件存在。
7. 完成后说明：重排块改哪个文件；做一个变体你复制什么。
```

### ⑤ 我们的 structure

```
email/
├── email.json
├── blocks/
│   ├── header.md
│   ├── article.md
│   ├── cta.md
│   └── footer.md
└── Email.tsx
```

### ⑥ 我们的 manifest

```json
[
  { "id": "header",  "file": "blocks/header.md",  "status": "visible" },
  { "id": "article", "file": "blocks/article.md", "status": "visible" },
  { "id": "cta",     "file": "blocks/cta.md",     "status": "visible" },
  { "id": "promo",   "file": "blocks/promo.md",   "status": "hidden"  }
]
```

一个变体就是一份新的 `email.json`,以不同顺序复用同样的块文件、并把 `promo` 打开——没有任何内容被复制。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— id 唯一、每个块文件存在。

**2. 三问探针** —— *manifest / 是 / 不*:
- 重排块,会改任何块内容文件吗?(正确答案:不——只改 `email.json`。)
- 两个变体能共用同一批块文件吗?(正确答案:能。)
- 为一次发送隐藏 promo,会把它从其他发送里也移除吗?(正确答案:不。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个邮件模板 builder"。

---

## 5. Doc / Notes App `tree`

*产品类型:doc app · wiki / 知识库 · page builder。原型 ② Tree。*

### ① 这个 pattern 是什么

你在建一个**文档产品**——页面套页面、章节含子章节。语义在于*嵌套*:一个页面拥有它的子页面;一个标题拥有它下面的块。这是一个 **Tree**——每个节点有稳定 id 和唯一 parent,而用户看到的路径(`Guide › Setup › Install`)是*沿着 parent 走出来的*,从不存储。

做对了,"把这节移到那页下"、"把子页提升为顶级"、"折叠一个分支"——各自都是一次指针改动。做错了——path 字符串*就是* identity——移动一个分支就会重写所有子孙的地址,并断掉所有指向它的链接。

同样的产品形状,别的域:**建站 / 页面 builder**(嵌套布局)、**知识库**(分类→文章)、**文件 / 资产管理器**(文件夹)、大纲编辑器。

**适合(产品类型):**
- Doc & notes app
- Wiki & 知识库
- 建站 / 页面 builder
- 文件 & 资产管理器

*甜点区提示:* 任何超过几十个节点、被 agent 反复重塑的树。寥寥几个扁平页面不需要 tree manifest(§VII)。

### ② 产品要持续支撑什么

- "把 *Billing* 这节移到 *Account* 下。"
- "把 *Install* 提升为顶级页面。"
- "折叠 *Legacy* 分支——隐藏它,保留子节点。"
- "重排 *Getting Started* 的子节点。"

### ③ 用我们结构的效果

| 产品操作 | Tree 模型 | 朴素(path 字符串即 id) |
|---|---|---|
| 移动一个子树 | 改一个节点的 `parent` + 它在 `children` 里的位置 | 重写每个子孙的 path;所有入链断 |
| 提升 / 换父 | 一次指针更新 | 整条分支级联重命名 |
| 重排同级 | 重排父节点 `children[]` 里的 id | 同级间 position 漂移 |
| 重命名节点 | 改 `title`;id 和它的链接不动 | 重命名=新 path=引用断 |
| 隐藏分支 | 分支根节点设 `status: "hidden"` | 删了才隐藏;丢掉整个子树 |

面包屑、侧边树、"AI 帮我重组这些文档"——全在这之上:节点的 identity 是它的 id,位置只是一个指针。

### ④ 我们的 prompt

```
为一个嵌套文档产品（页面套页面）搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个节点是 nodes/ 下的独立 markdown 文件（如 install.md）。
2. tree.json 掌管层级：一个 nodes 映射 { file, children: string[], status }，加一个 root 数组存顶级 id。
   一个节点的 parent 由「谁的 children 包含它」隐含决定。
3. id 是稳定语义字符串（"install"）；展示用的路径（Account › Billing）在渲染时沿 parent 走出来，从不存储。
4. status 为 visible | hidden；隐藏一个分支保留它的文件和子节点。
5. 渲染器读 tree.json 并遍历；不硬编码任何路径或嵌套。
6. 提供 ops.ts：moveNode(id, newParentId, afterId)、reorder(parentId, orderedIds)、
   promote(id)、hide(id)、show(id)。
7. 提供 validate()：任何 children[] 里的每个 id 都是存在的节点；没有节点是自己的祖先（无环）；
   每个非根节点恰好出现在一个 children[] 里。
8. 完成后说明：移动一节改哪个文件；重命名一页什么保持稳定。
```

### ⑤ 我们的 structure

```
docs/
├── tree.json
├── nodes/
│   ├── getting-started.md
│   ├── install.md
│   ├── account.md
│   └── billing.md
└── DocTree.tsx
```

### ⑥ 我们的 manifest

`tree.json` 只存结构;路径从不写下来:

```json
{
  "root": ["getting-started", "account"],
  "nodes": {
    "getting-started": { "file": "nodes/getting-started.md", "children": ["install"], "status": "visible" },
    "install":         { "file": "nodes/install.md",         "children": [],          "status": "visible" },
    "account":         { "file": "nodes/account.md",         "children": ["billing"], "status": "visible" },
    "billing":         { "file": "nodes/billing.md",         "children": [],          "status": "hidden"  }
  }
}
```

`Account › Billing` 是沿 parent 算出来的,所以把 `billing` 移到别的节点下,不会断掉任何存储的路径或链接——链接指向 id `billing`。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个 child id 都能解析到节点;无环(没有节点是自己的祖先);每个非根节点恰有一个 parent。

**2. 三问探针** —— *manifest / 零 / 不*:
- 把一节移到新 parent,会改几个 **节点** 文件?(正确答案:零——只改 `tree.json`。)
- 重命名一页的标题,会断掉指向它的链接吗?(正确答案:不——链接用 id。)
- 隐藏一个分支,它的子节点还在吗?(正确答案:在。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个文档 app"。

---

## 6. Website / Page Builder `tree`

*产品类型:建站 builder · 页面 / 布局编辑器 · 可视化 app builder。原型 ② Tree。*

### ① 这个 pattern 是什么

你在建一个**可视化 builder**——区块含行、行含列、列含块。语义是**归属**:一个节点的 parent 就是它的布局容器。这是一个 **Tree**——每个元素有稳定 id 和 parent,它的渲染路径是导出的。做对了,"把这个块移进那一列"、"把这几个包进一个容器"、"重排区块"都是指针编辑。做错了——元素按 DOM 下标路径寻址(`section[1].row[0].col[2]`)——拖动一个块就会给它的同级重新编号,并让绑在旧路径上的每条样式和交互脱钩。

**适合(产品类型):**
- 建站 & 页面 builder
- 邮件布局编辑器
- 可视化 app / 原型 builder

*甜点区提示:* 有真实嵌套、会被重排的布局;单一扁平区块不需要树。

### ② 产品要持续支撑什么

- "把这个按钮移进 hero 那一列。"
- "把这三张卡片包进一个新容器。"
- "重排:把 pricing 区块移到 features 上面。"
- "在移动端隐藏这个区块。"

### ③ 用我们结构的效果

| 产品操作 | Tree 模型 | 朴素(DOM 下标路径即 id) |
|---|---|---|
| 移动一个块 | 改它的 `parent` + 位置 | 给每个同级重新编号;绑在旧路径的样式断 |
| 包裹一个选区 | 插入一个容器节点,把选区换父 | 给下面所有东西重建下标路径 |
| 重排区块 | 重排 `root` 里的 id | position 漂移;响应式规则跟着错的节点 |
| 响应式隐藏 | 按 id 的 `status` / `hiddenOn` | 删了再恢复,丢掉嵌套内容 |

### ④ 我们的 prompt

```
为一个可视化 page builder 搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个元素是 blocks/ 下的一个节点（如 hero.json），存它的 type 和 props。
2. tree.json 掌管布局：一个 nodes 映射 { file, children: string[], status } 和一个 root 数组。
   一个节点的 parent 是「谁在 children 里列了它」。
3. id 是稳定字符串；渲染路径沿 parent 走出来，从不存储。
4. status 为 visible | hidden（可选 hiddenOn 断点）；隐藏保留子节点。
5. 渲染器遍历 tree.json；组件读自己的 props 文件，不硬编码任何路径。
6. 提供 ops.ts：moveNode(id, newParentId, afterId)、wrap(ids, containerType)、
   reorder(parentId, orderedIds)、hide(id)。
7. 提供 validate()：每个 child id 存在；无环；每个非根节点恰有一个 parent。
8. 完成后说明：移动一个块改哪些文件；重排区块改哪一个文件。
```

### ⑤ 我们的 structure

```
site/
├── tree.json
├── blocks/
│   ├── hero.json
│   ├── features.json
│   └── pricing.json
└── Renderer.tsx
```

### ⑥ 我们的 manifest

```json
{
  "root": ["hero", "features", "pricing"],
  "nodes": {
    "hero":     { "file": "blocks/hero.json",     "children": ["hero-cta"], "status": "visible" },
    "hero-cta": { "file": "blocks/hero-cta.json", "children": [],           "status": "visible" },
    "features": { "file": "blocks/features.json", "children": [],           "status": "visible" },
    "pricing":  { "file": "blocks/pricing.json",  "children": [],           "status": "hidden"  }
  }
}
```

把 `hero-cta` 拖进 `features`,只有它的 parent 指针变了——它的 props 文件和它自己的 id 都不动。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个 child id 存在、无环、每个非根节点一个 parent。

**2. 三问探针** —— *指针 / 零 / 不*:
- 把一个块移到另一个容器,变的是什么——指针还是下标路径?(正确答案:指针。)
- 会改几个 **块** 文件?(正确答案:零——只改 `tree.json`。)
- 重排区块,会让某区块的响应式规则脱钩吗?(正确答案:不——规则按 id 键控。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个拖拽建站工具"。

---

## 7. Wiki / Knowledge Base `tree`

*产品类型:wiki · 知识库 · help center。原型 ② Tree。*

### ① 这个 pattern 是什么

你在建一个**知识产品**——分类含子分类含文章。语义是**归属**:一篇文章的面包屑和 URL 来自它坐在哪。这是一个 **Tree**——分类和文章都是有稳定 id 的节点;路径是导出的。做对了,"把一篇文章移到另一个分类"、"合并两个分类"、"归档一节"都是指针编辑。做错了——分类作为字符串存在每篇文章上——重命名一个分类就会让每篇引用它的文章变孤儿,并断掉每个 URL。

**适合(产品类型):**
- Wiki & 内部知识库
- Help center & 支持门户
- 文档站点

*甜点区提示:* 会长到几十上百篇、会被重组的知识;归档而非删除让历史干净。

### ② 产品要持续支撑什么

- "把这篇文章从 *Billing* 移到 *Account*。"
- "重排顶级分类。"
- "归档过时的 *v1 API* 一节——保留文章。"
- "把 *Guides* 拆成 *Beginner* 和 *Advanced*。"

### ③ 用我们结构的效果

| 产品操作 | Tree 模型 | 朴素(分类字符串在文章上) |
|---|---|---|
| 移动一篇文章 | 改它在分类 `children` 里的位置 | 重写文章的分类 + 它的 URL |
| 重命名分类 | 改 `title`;id 和链接不动 | 每篇引用旧字符串的文章都断 |
| 合并 / 拆分分类 | 重指 children | 手动给每篇受影响的文章重打标签 |
| 归档一节 | 节点设 `status: "archived"` | 删了才隐藏;丢掉文章 |

### ④ 我们的 prompt

```
为一个知识库产品搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个节点是 nodes/ 下的文件：文章带正文；分类是容器。
2. tree.json 掌管层级：一个 nodes 映射 { kind: "category"|"article", file?, children: string[], status }
   加一个 root 数组。parent 由 children 隐含。
3. id 是稳定 slug；面包屑和 URL 从路径导出，从不存储。
4. status 为 visible | archived；归档保留文件和子节点。
5. 提供 ops.ts：moveNode(id, newParentId, afterId)、reorder(parentId, orderedIds)、
   archive(id)、restore(id)。
6. 提供 validate()：每个 child id 存在；kind 规则成立（文章无子节点）；无环。
7. 完成后说明：移动一篇文章改哪个文件；重命名分类什么保持稳定。
```

### ⑤ 我们的 structure

```
kb/
├── tree.json
├── nodes/
│   ├── account.md
│   ├── billing.md
│   └── reset-password.md
└── KnowledgeBase.tsx
```

### ⑥ 我们的 manifest

```json
{
  "root": ["account"],
  "nodes": {
    "account":        { "kind": "category", "children": ["billing", "reset-password"], "status": "visible" },
    "billing":        { "kind": "article", "file": "nodes/billing.md",        "children": [], "status": "visible" },
    "reset-password": { "kind": "article", "file": "nodes/reset-password.md",  "children": [], "status": "archived" }
  }
}
```

重命名 *Account*,它下面每篇文章都保留自己的 id 和 URL——变的是标签,不是 identity。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个 child id 存在;文章无子节点;无环。

**2. 三问探针** —— *指针 / 不 / 是*:
- 移动一篇文章,变的是它的分类字符串还是一个指针?(正确答案:指针。)
- 重命名分类,会断它文章的 URL 吗?(正确答案:不。)
- 归档一节,它的文章还能恢复吗?(正确答案:能。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个 help center"。

---

## 8. File / Asset Manager `tree`

*产品类型:文件管理器 · 数字资产管理(DAM) · 媒体库。原型 ② Tree。*

### ① 这个 pattern 是什么

你在建一个**文件产品**——文件夹套文件夹装资产。语义是**归属**,而其他一切(分享链接、别的 app 的引用)都指*进*这棵树。这是一个 **Tree**——文件夹是节点,资产是叶子,完整路径是导出的。做对了,"移动一个文件夹"、"重命名一个文件夹"、"分享一个子树"都是指针编辑。做错了——完整路径*就是* key——移动一个文件夹就会重写每个子孙的 key,并断掉每个分享链接和入链引用。

**适合(产品类型):**
- 文件管理器 & 云盘
- 数字资产管理器
- 媒体 & 照片库

*甜点区提示:* 一边被重组、一边被链接指入的存储;稳定 id 是让分享在移动后仍然活着的关键。

### ② 产品要持续支撑什么

- "把 *2024* 文件夹移到 *Archive* 下。"
- "把 *Drafts* 重命名为 *Working*——保留每个分享链接。"
- "给这些资产打 *approved* 标签;隐藏被拒的。"
- "恢复我昨天移动的那个文件夹。"

### ③ 用我们结构的效果

| 产品操作 | Tree 模型 | 朴素(完整路径即 key) |
|---|---|---|
| 移动一个文件夹 | 改它的 `parent` 指针 | 重写每个子孙的 key;断掉每个分享链接 |
| 重命名文件夹 | 改 `name`;id 和链接不动 | 新路径=每个入链引用断 |
| 打标签 / 隐藏资产 | 按 id 的 `status` / `tags` | 基于位置的标记,重组就烂 |
| 恢复一次移动 | 把 parent 指回去 | 凭记忆重建路径 |

### ④ 我们的 prompt

```
为一个文件 / 资产管理器搭建数据层，让它对用户和 AI agent 都保持可编辑，且外部分享链接必须撑过重组。

要求：
1. 每个节点是 tree.json 里的一项：文件夹是容器，资产通过一个稳定 id（绝不是路径）引用一个存储 blob。
2. tree.json 掌管层级：一个 nodes 映射 { kind: "folder"|"asset", name, ref?, children: string[], status }
   加一个 root 数组。parent 由 children 隐含。
3. 展示路径沿 parent 走出来；分享链接指向一个节点 id。
4. status 为 visible | hidden；标签按节点 id 键控。
5. 提供 ops.ts：moveNode(id, newParentId)、rename(id, name)、tag(id, tags)、hide(id)。
6. 提供 validate()：每个 child id 存在；无环；每个资产 ref 可解析。
7. 完成后说明：移动一个文件夹会断什么（外部不断）；重命名什么保持稳定。
```

### ⑤ 我们的 structure

```
drive/
├── tree.json
├── blobs/
│   ├── a1b2.bin
│   └── c3d4.bin
└── FileManager.tsx
```

### ⑥ 我们的 manifest

```json
{
  "root": ["projects"],
  "nodes": {
    "projects": { "kind": "folder", "name": "Projects", "children": ["logo", "deck"], "status": "visible" },
    "logo":     { "kind": "asset", "name": "logo.svg", "ref": "blobs/a1b2.bin", "children": [], "status": "visible" },
    "deck":     { "kind": "asset", "name": "deck.pdf", "ref": "blobs/c3d4.bin", "children": [], "status": "hidden" }
  }
}
```

一个分享链接指向节点 id `logo`;移动或重命名它的文件夹,链接依然解析——id 从没动过。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个 child id 存在、无环、每个资产 `ref` 可解析。

**2. 三问探针** —— *指针 / 是 / 不*:
- 移动一个文件夹,变的是一个指针还是每个子孙的 key?(正确答案:指针。)
- 分享链接能撑过文件夹重命名吗?(正确答案:能。)
- 移动一个文件夹,会重写它子节点存储的 id 吗?(正确答案:不。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个文件管理器"。

---

## 9. Automation Builder `graph`

*产品类型:automation builder · agent 编排器 · 数据管道工具。原型 ③ Graph。*

### ① 这个 pattern 是什么

你在建一个**自动化产品**——用户把触发器接到动作:*当表单提交 → 建工单 → 发消息。* 语义在于**步骤之间的连接**,不在它们在画布上的顺序。这是一个 **Graph**:节点有稳定 id,边引用这些 id。

做对了,"在中间插一步"、"改接一个分支"、"删一个节点"——各自只碰到相关的边。做错了——步骤用数组下标连接——插一个节点就悄悄把后面所有连接都接错。这是 `validate` 最能体现价值的原型:一条指向已不存在节点的边,就是一个悬空外键。

同样的产品形状,别的域:**agent / LLM-flow 编排器**、**数据管道**(模型 + 依赖)、**状态机**、IaC(资源引用资源)。

**适合(产品类型):**
- Automation / workflow builder
- Agent & LLM-flow 编排器
- 数据管道 / 转换工具
- 状态机

*甜点区提示:* ~10 个节点以上、随时间被编辑的图。两步的流程硬编码就好;manifest 是在分支和引用变多时回本。

### ② 产品要持续支撑什么

- "在 *submit* 和 *create-ticket* 之间插一个 *approval* 步骤。"
- "把 *rejected* 分支改接到 *notify-owner*。"
- "删掉 *legacy-webhook* 节点。"
- "禁用这个节点但不删它的连接。"

### ③ 用我们结构的效果

| 产品操作 | Graph 模型 | 朴素(边用节点下标) |
|---|---|---|
| 中间插一个节点 | 加节点 + 两条边;其他每条边都不动 | 后面每个下标移位;边指向错的节点 |
| 改接一个分支 | 改一条边的 `to` | 手动重算下标 |
| 删一个节点 | 删节点 + 它的边;`validate` 标出悬空边 | 悄无声息的悬空连接,运行时才发现 |
| 禁用一个节点 | `status: "disabled"`;边原地保留 | 删了才禁用;丢掉接线 |

画布、"试运行"、"AI 帮我加一个审批步骤"——全在这之上:一条连接按 id 命名它的两端,而不是按它们坐在哪。

### ④ 我们的 prompt

```
为一个自动化 / workflow 产品搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个节点是 nodes/ 下的独立文件（如 on-submit.json），存它的 type 和 config。
2. graph.json 掌管接线：一个 nodes 的 id 数组，和一个 edges 的 { from, to, label } 数组——
   from/to 是节点 id，绝不是下标。
3. id 是稳定语义字符串（"create-ticket"）；增删节点从不重编号任何东西。
4. status 为 enabled | disabled；禁用一个节点保留它的边。
5. 运行器读 graph.json 遍历边；不硬编码任何顺序。
6. 提供 ops.ts：addNode(id, file)、connect(fromId, toId, label)、disconnect(fromId, toId)、
   rewire(fromId, newToId)、disable(id)、enable(id)。
7. 提供 validate()：每条边的 from 和 to 都是存在的节点（无悬空边）；无孤立节点；
   每个节点都能从某个触发器到达。
8. 完成后说明：中间插一步改哪些边；删一个节点 validate 抓什么。
```

### ⑤ 我们的 structure

```
flow/
├── graph.json
├── nodes/
│   ├── on-submit.json
│   ├── create-ticket.json
│   └── post-message.json
└── FlowCanvas.tsx
```

### ⑥ 我们的 manifest

`graph.json` 存接线;边引用节点 id:

```json
{
  "nodes": ["on-submit", "create-ticket", "post-message"],
  "edges": [
    { "from": "on-submit",     "to": "create-ticket", "label": "always" },
    { "from": "create-ticket", "to": "post-message",  "label": "on success" }
  ]
}
```

要在 `on-submit` 和 `create-ticket` 之间插入 `approval`,你加一个节点、重接两条边——其他每条边都和原来一模一样。哪里都没有下标,就没有东西会漂移。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— gallery 里最清晰的外键检查:没有边指向缺失的节点(无悬空边)、无孤立节点、每个节点都能从触发器到达。

**2. 三问探针** —— *两条边 / 不 / 是*:
- 中间插一个节点,会改几条 **其他** 边?(正确答案:零——你加两条。)
- 插一个节点会改接任何已有连接吗?(正确答案:不。)
- 删掉一个节点后,`validate` 会抓到随之悬空的边吗?(正确答案:是。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个 workflow builder"。

---

## 10. Whiteboard / Diagram Tool `graph`

*产品类型:白板 · 画图工具 · 思维导图。原型 ③ Graph。*

### ① 这个 pattern 是什么

你在建一个**画图产品**——形状用箭头连起来。语义是**连接**,不是像素。这是一个 **Graph**——形状是有稳定 id 的节点,连接线是引用节点 id 的边。做对了,"删一个形状"、"把箭头改接"、"在一条边上插一个节点"只碰相关的边。做错了——连接线绑在形状的数组下标或 x/y 上——删一个形状就会让箭头指向空,或指向滑进那个槽位的别的形状。

**适合(产品类型):**
- 白板
- 流程图 & 画图工具
- 思维导图 & 组织架构 builder

*甜点区提示:* 会被重构、而不只画一次的图;连接线必须跟着它们的形状。

### ② 产品要持续支撑什么

- "把这条箭头改接到 *Approved* 框。"
- "删掉这个形状,清理它的箭头。"
- "往这条箭头上落一个节点,把它一分为二。"
- "把这几个形状编成一个容器。"

### ③ 用我们结构的效果

| 产品操作 | Graph 模型 | 朴素(连接线按下标 / 坐标) |
|---|---|---|
| 改接一条箭头 | 改一条边的 `to` | 从位置重算端点 |
| 删一个形状 | 删节点 + 它的边;`validate` 标出漏网 | 箭头指向空,或指向错的形状 |
| 用节点切分一条边 | 一条边换成两条,加一个节点 | 重新推导它周围每个下标 |
| 移动一个形状 | 改节点的 x/y;边跟着 id | 连接线吸附到附近的东西 |

### ④ 我们的 prompt

```
为一个画图 / 白板产品搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个形状是 nodes/ 下的一个节点（如 n1.json），带几何和标签。
2. graph.json 掌管接线：一个 nodes 的 id 数组和一个 edges 的 { id, from, to } 数组——
   from/to 是节点 id，绝不是位置。
3. 删一个节点会删它的边；validate 必须抓到任何残留的悬空边。
4. 提供 ops.ts：addNode(id, file)、connect(fromId, toId)、reconnect(edgeId, newToId)、
   deleteNode(id)、splitEdge(edgeId, newNodeId)。
5. 提供 validate()：每条边的 from 和 to 都是存在的节点；无悬空边。
6. 完成后说明：删一个形状它的箭头怎么办；改接改哪条边。
```

### ⑤ 我们的 structure

```
board/
├── graph.json
├── nodes/
│   ├── n1.json
│   ├── n2.json
│   └── n3.json
└── Canvas.tsx
```

### ⑥ 我们的 manifest

```json
{
  "nodes": ["start", "review", "approved"],
  "edges": [
    { "id": "e1", "from": "start",  "to": "review" },
    { "id": "e2", "from": "review", "to": "approved" }
  ]
}
```

删掉 `review`,`validate` 立刻报告 `e1` 和 `e2` 悬空——你永远不会把指向空洞的箭头发出去。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 没有边指向缺失的节点。

**2. 三问探针** —— *一条边 / 抓到 / 不*:
- 改接一条箭头,变的是一条边还是一个坐标?(正确答案:一条边。)
- 删掉一个形状后,`validate` 会抓到它孤立的箭头吗?(正确答案:是。)
- 移动一个形状,它的箭头会吸附到邻居吗?(正确答案:不——边持有 id。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个流程图工具"。

---

## 11. Data Pipeline Tool `graph`

*产品类型:数据管道 / ETL 工具 · 构建系统 · 任务调度器。原型 ③ Graph。*

### ① 这个 pattern 是什么

你在建一个**数据管道产品**——依赖上游变换的变换,一个 DAG。语义是**依赖**。这是一个 **Graph**——每个模型是有稳定 id 的节点,边是它的依赖,运行器按边做拓扑排序。做对了,"插一个 staging 模型"、"改接一个依赖"、"禁用一个模型"都是边编辑。做错了——执行顺序作为手工维护的列表——插一个模型就得手动给下游全部重排,而一个依赖环直到运行时死锁才被发现。

**适合(产品类型):**
- ETL / 数据管道工具
- 构建系统 & 任务运行器
- 依赖 & 作业调度器

*甜点区提示:* 依赖图随模型增加而变化的管道;环检查能救一次凌晨两点的事故。

### ② 产品要持续支撑什么

- "在 *raw* 和 *report* 之间插一个 *staging* 模型。"
- "把 *report* 改成读 *staging* 而不是 *raw*。"
- "禁用 *legacy-sync*,别丢它的依赖。"
- "如果某次编辑引入了环,警告我。"

### ③ 用我们结构的效果

| 产品操作 | Graph 模型 | 朴素(手工维护的顺序列表) |
|---|---|---|
| 插一个 staging 模型 | 加一个节点 + 两条依赖边 | 手动给每个下游模型重排 |
| 改接一个依赖 | 改一条边的源 | 重排列表然后祈祷 |
| 禁用一个模型 | `status: "disabled"`;依赖保留 | 删了它;下游悄悄失去输入 |
| 防止一个环 | `validate` 在运行前拒绝 | 运行时才发现死锁 |

### ④ 我们的 prompt

```
为一个数据管道产品（变换的 DAG）搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个模型是 models/ 下的文件（如 staging.sql），带它的变换。
2. graph.json 掌管 DAG：一个 nodes 的模型 id 数组和一个 edges 的 { from, to } 数组，
   意为「to 依赖 from」——id，绝不是位置。
3. 执行顺序由边的拓扑排序导出，从不作为列表存储。
4. status 为 enabled | disabled；禁用保留边。
5. 提供 ops.ts：addModel(id, file)、addDep(fromId, toId)、removeDep(fromId, toId)、disable(id)。
6. 提供 validate()：每条边的端点都是存在的模型；无环（拓扑序必须可算）；无孤立模型。
7. 完成后说明：插一个 staging 模型改哪些边；一个环怎么被抓到。
```

### ⑤ 我们的 structure

```
pipeline/
├── graph.json
├── models/
│   ├── raw.sql
│   ├── staging.sql
│   └── report.sql
└── Runner.ts
```

### ⑥ 我们的 manifest

```json
{
  "nodes": ["raw", "staging", "report"],
  "edges": [
    { "from": "raw",     "to": "staging" },
    { "from": "staging", "to": "report" }
  ]
}
```

运行器从边里排出 `raw → staging → report`;加一个模型就加边,从不重编号一个运行顺序。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个依赖都指向真实模型;无环;每个模型可达。

**2. 三问探针** —— *边 / 不 / 抓到*:
- 中间插一个模型,你要重排一个列表吗?(正确答案:不——你加边。)
- 运行顺序是存的还是算的?(正确答案:从边算的。)
- 如果一次编辑造出一个环,`validate` 会在运行前抓到吗?(正确答案:是。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个数据管道工具"。

---

## 12. Agent / LLM-Flow Orchestrator `graph`

*产品类型:agent 编排器 · LLM-flow builder · prompt-chain 设计器。原型 ③ Graph。*

### ① 这个 pattern 是什么

你在建一个**agent 编排产品**——步骤(prompt、工具、路由)连成一个带条件分支的流。语义是**步骤之间的转移**,包括"失败时"和"条件成立时"。这是一个 **Graph**——每个步骤是有稳定 id 的节点,边是带条件的转移。做对了,"插一个 guardrail"、"加一个重试分支"、"换一个模型节点"都是边/节点编辑。做错了——步骤在一个数组里从上往下跑——加一个分支就破坏了线性假设,第一次走非顺利路径就路由错。

**适合(产品类型):**
- Agent 编排器
- LLM-flow & prompt-chain builder
- RAG 管道设计器

*甜点区提示:* 有分支和重试、随产品演进而编辑的流;可达性检查能抓到死步骤。

### ② 产品要持续支撑什么

- "在 *plan* 和 *act* 之间插一个 *safety-check* 步骤。"
- "遇到 *tool-error* 时,分支去 *retry* 而不是失败。"
- "换 *draft* 步骤的模型和 config。"
- "先禁用 *summarize* 步骤。"

### ③ 用我们结构的效果

| 产品操作 | Graph 模型 | 朴素(线性步骤数组) |
|---|---|---|
| 插一个 guardrail | 加一个节点 + 两条边 | 往数组里插;每个分支假设都移位 |
| 加一个条件分支 | 加一条带 `when` 的边 | 线性列表里没它的位置 |
| 换一个步骤的 config | 改那个节点的文件 | 按下标找它,可能改错步骤 |
| 禁用一个步骤 | `status: "disabled"`;边保留 | 删了它;链悄悄接错 |

### ④ 我们的 prompt

```
为一个 agent / LLM-flow 编排器搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个步骤是 steps/ 下的文件（如 plan.json），带它的 type（prompt|tool|router）和 config。
2. graph.json 掌管流：一个 nodes 的步骤 id 数组和一个 edges 的 { from, to, when } 数组——
   from/to 是 id；when 是条件或 "always"。
3. status 为 enabled | disabled；禁用一个步骤保留它的边。
4. 运行器从入口节点开始，沿条件匹配的边走。
5. 提供 ops.ts：addStep(id, file)、connect(fromId, toId, when)、branch(fromId, toId, when)、disable(id)。
6. 提供 validate()：每条边的端点都是存在的步骤；每个分支条件格式正确；每个步骤从入口可达；无意外死端。
7. 完成后说明：插一个 guardrail 改哪些边；一个死步骤怎么被找到。
```

### ⑤ 我们的 structure

```
agent/
├── graph.json
├── steps/
│   ├── plan.json
│   ├── act.json
│   └── retry.json
└── Orchestrator.ts
```

### ⑥ 我们的 manifest

```json
{
  "nodes": ["plan", "act", "retry"],
  "edges": [
    { "from": "plan", "to": "act",   "when": "always" },
    { "from": "act",  "to": "retry", "when": "tool-error" },
    { "from": "retry","to": "act",   "when": "always" }
  ]
}
```

在 `plan` 和 `act` 之间插 `safety-check`——加一个节点、重指一条边——`tool-error → retry` 分支纹丝不动。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个转移都指向真实步骤;每个步骤从入口可达;无格式错误的条件。

**2. 三问探针** —— *边 / 不 / 抓到*:
- 插一个 guardrail,会改几个已有分支?(正确答案:零——你重指一条边。)
- 加一个分支需要给步骤数组重编号吗?(正确答案:不。)
- `validate` 会标出没有任何东西路由过去的步骤吗?(正确答案:是。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个 agent flow builder"。

---

## 13. Project Tracker `grid`

*产品类型:project / issue tracker · 表格 / 数据库 app · CRM。原型 ④ Grid。*

### ① 这个 pattern 是什么

你在建一个**项目追踪产品**——卡片住在列里(*Todo / Doing / Done*),或者带类型化列的表格中的行。语义是**二维的**:一张卡由 *(它的 id, 它所在的列)* 寻址;一个单元格由 *(rowId, colId)* 寻址。这是一个 **Grid**。

做对了,"把卡移到 Done"、"加一列"、"重排行"——各自只碰 id。做错了——单元格按 *(行号, 列号)* 键控——插入一个列就把每个值挪一格,悄悄把数据错位。

同样的产品形状,别的域:**表格 / 数据库 app**、**CRM**(deal × 阶段)、BI 表、排期网格。

**适合(产品类型):**
- Project / issue tracker & kanban 看板
- 表格 / 数据库 app
- CRM & pipeline
- BI / dashboard 表

*甜点区提示:* 会增长列和行、会被重组的看板与表格。固定的 3×3 表不需要这个。

### ② 产品要持续支撑什么

- "把 *login-bug* 卡移到 *Done*。"
- "在 *Doing* 和 *Done* 之间加一个 *Blocked* 列。"
- "重排:把 *Doing* 放到 *Todo* 前。"
- "归档 *Q1* 列——保留它的卡。"

### ③ 用我们结构的效果

| 产品操作 | Grid 模型 | 朴素(单元格 = 行号, 列号) |
|---|---|---|
| 把卡跨列移动 | 改卡的 `column` id + 它的位置 | 重算下标;可能落到错的列 |
| 加一列 | 往 `columns[]` 加一个 id | 每个单元格的列号移位;数据错位 |
| 重排列 / 行 | 重排 id 数组 | 值跟着错的表头 |
| 归档一列 | `status: "archived"`;卡保留它的列 id | 删了才隐藏;把卡变孤儿 |

跨列拖拽、保存的筛选、"AI 帮我加一个 Blocked 列"——全在这之上:一张卡按 id 命名它的列,所以重排轴永不挪动卡的数据。

### ④ 我们的 prompt

```
为一个项目追踪产品（卡片在列里）搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每张卡是 cards/ 下的独立 markdown 文件（如 login-bug.md）。
2. board.json 掌管两个轴：一个 columns 数组 { id, label, status }，和一个 cards 映射
   { file, column, order }——column 是列 id，order 是卡在列内的位置。
3. 卡 id 和列 id 都是稳定语义字符串；绝不用行 / 列的数字位置来寻址卡或单元格。
4. status 为 visible | archived；归档一列保留它的卡和它们的列 id。
5. 看板读 board.json；不硬编码任何列或卡的位置。
6. 提供 ops.ts：moveCard(id, toColumnId, afterId)、addColumn(id, label)、
   reorderColumns(orderedIds)、archiveColumn(id)。
7. 提供 validate()：每个 card.column 都在 columns 里；列 id 唯一;卡 id 唯一。
8. 完成后说明：加一列时卡值会不会挪；移动一张卡改哪个文件。
```

### ⑤ 我们的 structure

```
board/
├── board.json
├── cards/
│   ├── login-bug.md
│   └── dark-mode.md
└── Board.tsx
```

### ⑥ 我们的 manifest

`board.json` 存两个轴;一张卡按 id 指向它的列:

```json
{
  "columns": [
    { "id": "todo",  "label": "Todo",  "status": "visible" },
    { "id": "doing", "label": "Doing", "status": "visible" },
    { "id": "done",  "label": "Done",  "status": "visible" }
  ],
  "cards": {
    "login-bug": { "file": "cards/login-bug.md", "column": "doing", "order": 1 },
    "dark-mode": { "file": "cards/dark-mode.md", "column": "todo",  "order": 1 }
  }
}
```

在 `doing` 和 `done` 之间加一个 `blocked` 列,没有一张卡会挪——卡引用的是列的名字,不是它的位置。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个 `card.column` 都是真实的列 id;列 id 和卡 id 各自唯一。

**2. 三问探针** —— *不 / 零 / 是*:
- 在两列之间加一列,任何卡值会挪吗?(正确答案:不。)
- 把一张卡跨列移动,会改几个 **卡** 文件?(正确答案:零——只改 `board.json`。)
- 重排列之后,每张卡还显示在预期的表头下吗?(正确答案:是。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个看板"。

---

## 14. Spreadsheet / Database App `grid`

*产品类型:电子表格 · 数据库 / 表格 app · 数据网格。原型 ④ Grid。*

### ① 这个 pattern 是什么

你在建一个**电子表格产品**——行和类型化的列,一个单元格由 *(rowId, colId)* 寻址,公式引用别的单元格。这是一个 **Grid**。做对了,"插一列"、"排序行"、"改一列的类型"都让每个值和公式寻址正确。做错了——单元格在一个二维数组里按 *(行号, 列号)*、公式按单元格字母——插一列就把每个值右移、每个公式指向错的单元格。

**适合(产品类型):**
- 电子表格
- 数据库 / 表格 app
- 数据网格 & 内部工具

*甜点区提示:* 列和行会被插入、重排、被公式引用的表;id 寻址是让公式保持正确的关键。

### ② 产品要持续支撑什么

- "在 *cost* 和 *price* 之间插一个 *margin* 列。"
- "按 *revenue* 排序行——保留它们的身份。"
- "把 *date* 从文本改成日期类型。"
- "隐藏 *internal-notes* 列。"

### ③ 用我们结构的效果

| 产品操作 | Grid 模型 | 朴素(单元格 = 行号, 列号) |
|---|---|---|
| 插一列 | 加一个 `{id, name, type}`;单元格按 colId 键控 | 每个列号移位;值错位 |
| 排序 / 重排行 | 重排 rowIds;单元格跟着 rowId | 行数据从它的身份脱钩 |
| 改一列的类型 | 改那列的 `type` | 按位置重新解析,可能改错列 |
| 公式引用 | 引用一个 colId(`price * margin`) | 引用 `C2`,一插入就烂 |

### ④ 我们的 prompt

```
为一个电子表格 / 数据库产品搭建数据层，让它对用户和 AI agent 都保持可编辑，且公式必须撑过列和行的编辑。

要求：
1. schema.json 掌管列：一个 { id, name, type } 的数组；id 是稳定字符串。
2. 每一行是 rows/ 下的一条记录（如 r001.json），按列 id 键控，绝不按字母或下标。
3. 公式引用列 id（和行 id），绝不引用单元格字母或位置。
4. 提供 ops.ts：addColumn(id, name, type)、reorderColumns(orderedIds)、sortRows(byColId)、
   setType(colId, type)、hideColumn(colId)。
5. 提供 validate()：每个单元格 key 都是已定义的列 id；列 id 和行 id 唯一；每个公式引用可解析。
6. 完成后说明：插一列值会不会挪；公式引用什么。
```

### ⑤ 我们的 structure

```
sheet/
├── schema.json
├── rows/
│   ├── r001.json
│   └── r002.json
└── Grid.tsx
```

### ⑥ 我们的 manifest

```json
// schema.json —— 列
{
  "columns": [
    { "id": "cost",   "name": "Cost",   "type": "number" },
    { "id": "margin", "name": "Margin", "type": "number" },
    { "id": "price",  "name": "Price",  "type": "formula", "expr": "cost * (1 + margin)" }
  ]
}
```

```json
// rows/r001.json —— 一条按列 id 键控的记录
{ "id": "r001", "cost": 40, "margin": 0.5 }
```

在 `cost` 和 `margin` 之间插一列,每个值都不动——单元格按 `cost` / `margin` 键控,`price` 公式引用的是这些名字,不是 `C2`。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个单元格 key 都是真实列 id;id 唯一;公式引用可解析。

**2. 三问探针** —— *不 / colId / 是*:
- 插一列——已有的值会挪吗?(正确答案:不——按 colId 键控。)
- 公式引用什么——字母还是列 id?(正确答案:列 id。)
- 排序行——每行还保留自己的值吗?(正确答案:是——单元格随 rowId 走。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个电子表格 app"。

---

## 15. CRM / Pipeline `grid`

*产品类型:CRM · 销售 pipeline · 招聘 / 工单 tracker。原型 ④ Grid。*

### ① 这个 pattern 是什么

你在建一个**CRM 产品**——deal 在阶段(列)间移动,每个带类型化字段(金额、负责人、成交日期)。这是一个带字段注册表的 **Grid**:一个 deal 由 *(id, 阶段)* 寻址,它的数据由 *(dealId, fieldId)* 寻址。做对了,"把 deal 移到 Won"、"加一个阶段"、"加一个自定义字段"都碰 id。做错了——阶段作为列下标、字段作为列位置——插一个阶段就让每个 deal 路由错,加一个字段就让所有人的值移位。

**适合(产品类型):**
- CRM & 销售 pipeline
- 招聘 / 应聘 tracker
- 工单看板

*甜点区提示:* 随时间增加阶段和自定义字段的 pipeline;id 寻址让每个 deal 的数据在重组时仍然附着。

### ② 产品要持续支撑什么

- "把 *acme-corp* 移到 *Won*。"
- "在 *Won* 前插一个 *Negotiation* 阶段。"
- "加一个自定义字段 *续约日期*。"
- "归档 *Legacy* 阶段——保留它的 deal。"

### ③ 用我们结构的效果

| 产品操作 | Grid 模型 | 朴素(阶段下标 / 字段位置) |
|---|---|---|
| 移动一个 deal | 改 deal 的 `stage` id | 重算阶段下标 |
| 插一个阶段 | 往 `stages[]` 加一个 id | 每个阶段下标移位;deal 路由错 |
| 加一个自定义字段 | 往字段注册表加一个 id | 每个字段位置移位;值错位 |
| 归档一个阶段 | `status: "archived"`;deal 保留它的阶段 id | 删了才隐藏;把 deal 变孤儿 |

### ④ 我们的 prompt

```
为一个 CRM / pipeline 产品搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. stages.json 掌管 pipeline：一个 { id, label, status } 的数组。
2. fields.json 是自定义字段的注册表：{ id, label, type }。
3. 每个 deal 是 deals/ 下的文件（如 acme.json），存 { stage, fields: { fieldId: value } }；
   stage 是阶段 id，字段 key 是字段 id——绝不是位置。
4. 阶段的 status 为 active | archived；归档保留它的 deal 和它们的阶段 id。
5. 提供 ops.ts：moveDeal(id, toStageId)、addStage(id, label)、addField(id, label, type)、
   archiveStage(id)。
6. 提供 validate()：每个 deal.stage 都在 stages 里；每个字段 key 都在 fields 里；每个注册表内 id 唯一。
7. 完成后说明：插一个阶段 deal 会不会路由错；加一个字段值会不会挪。
```

### ⑤ 我们的 structure

```
crm/
├── stages.json
├── fields.json
├── deals/
│   ├── acme.json
│   └── globex.json
└── Pipeline.tsx
```

### ⑥ 我们的 manifest

```json
// stages.json
[
  { "id": "lead",  "label": "Lead",  "status": "active" },
  { "id": "won",   "label": "Won",   "status": "active" }
]
```

```json
// deals/acme.json —— 阶段 + 字段，全按 id
{ "id": "acme", "stage": "lead", "fields": { "amount": 12000, "owner": "sam" } }
```

插一个 `negotiation` 阶段,没有 deal 路由错;往 `fields.json` 加一个字段,没有 deal 的已有值移位——一切都按名字键控。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个 `deal.stage` 和字段 key 都已定义;每个注册表内 id 唯一。

**2. 三问探针** —— *不 / 不 / 是*:
- 插一个阶段——已有 deal 会路由错吗?(正确答案:不。)
- 加一个自定义字段——别的 deal 的值会移位吗?(正确答案:不。)
- 归档一个阶段——它的 deal 还能恢复吗?(正确答案:能。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个 CRM pipeline"。

---

## 16. BI / Dashboard Builder `grid`

*产品类型:BI dashboard builder · 报表设计器 · 监控看板。原型 ④ Grid。*

### ① 这个 pattern 是什么

你在建一个**dashboard 产品**——瓦片(tile)摆在网格上,每个带一个查询和一个图表。这是一个 **Grid**,其中瓦片的**身份是它的 id**,而它的位置(`x, y, w, h`)只是你能改的数据。做对了,"移动一个瓦片"、"改大小"、"换图表类型"都让瓦片的查询和它保存的下钻保持附着。做错了——瓦片的身份是它在布局数组里的槽位——重排 dashboard 就让每个瓦片的筛选脱钩、让每个深链到瓦片的链接断掉。

**适合(产品类型):**
- BI dashboard builder
- 报表 & 分析设计器
- 监控 / 运维看板

*甜点区提示:* 随时间被重排、被重新圈定范围的 dashboard,瓦片被链接和告警引用;id 寻址让这些引用活着。

### ② 产品要持续支撑什么

- "把 *revenue* 瓦片移到左上角。"
- "把 *funnel* 瓦片加宽一倍。"
- "把 *signups* 瓦片从柱状图换成折线。"
- "对高管视图隐藏 *debug* 瓦片。"

### ③ 用我们结构的效果

| 产品操作 | Grid 模型 | 朴素(瓦片身份 = 布局槽位) |
|---|---|---|
| 移动 / 改大小 | 改瓦片 id 上的 `x, y, w, h` | 重排就给瓦片重编号;筛选脱钩 |
| 加一个瓦片 | 加一个 `{id}` + 一条布局项 | 往数组里插;下游瓦片移位 |
| 换瓦片图表 | 改那个瓦片的文件 | 按位置定位,可能改错瓦片 |
| 按角色隐藏 | 按 id 的 `status` / `roles` | 删了再恢复,丢掉查询 |

### ④ 我们的 prompt

```
为一个 BI dashboard 产品搭建数据层，让它对用户和 AI agent 都保持可编辑，且深链和告警引用单个瓦片。

要求：
1. 每个瓦片是 tiles/ 下的文件（如 revenue.json），存它的查询和可视化 config。
2. layout.json 把瓦片 id 映射到 { x, y, w, h, status }；瓦片的身份是它的 id，位置是数据、绝不是身份。
3. 深链和告警引用一个瓦片 id，绝不引用一个槽位。
4. status 为 visible | hidden（可按角色）。
5. 提供 ops.ts：moveTile(id, x, y)、resize(id, w, h)、addTile(id, file)、hide(id)。
6. 提供 validate()：每条布局项都有一个瓦片文件；瓦片 id 唯一；网格里两个瓦片不重叠。
7. 完成后说明：重排看板时，每个瓦片什么保持附着。
```

### ⑤ 我们的 structure

```
dashboard/
├── layout.json
├── tiles/
│   ├── revenue.json
│   ├── signups.json
│   └── funnel.json
└── Dashboard.tsx
```

### ⑥ 我们的 manifest

```json
{
  "revenue": { "x": 0, "y": 0, "w": 6, "h": 4, "status": "visible" },
  "signups": { "x": 6, "y": 0, "w": 6, "h": 4, "status": "visible" },
  "funnel":  { "x": 0, "y": 4, "w": 12, "h": 4, "status": "hidden" }
}
```

把 `revenue` 拖到任何地方,它的查询文件、它保存的下钻、任何指向 `revenue` 的告警都保持附着——只是坐标变了。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每条布局项都有一个瓦片文件;id 唯一;无重叠。

**2. 三问探针** —— *坐标 / 是 / 不*:
- 移动一个瓦片,变的是它的坐标还是它的身份?(正确答案:坐标。)
- 一个指向瓦片的告警能撑过重排吗?(正确答案:能。)
- 重排看板会让一个瓦片保存的筛选脱钩吗?(正确答案:不。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个 dashboard builder"。

---

## 17. Design-System Tokens `registry`

*产品类型:design-system / token 管理器 · 本地化平台 · feature-flag 平台。原型 ⑤ Registry。*

### ① 这个 pattern 是什么

你在建一个**设计系统产品**——一个命名值(颜色、间距、字体)的注册表,产品其余部分*按名字*引用它:`color-brand`、`space-4`。没有顺序、没有嵌套;语义在于**名字是一份跨越许多文件的合同**。这是一个 **Registry**。

做对了,"重命名一个 token"、"弃用一个值"、"加一个主题"——都按名字传播,配一次 `validate` 扫出漏网的。做错了——组件硬编码字面值(`#3B82F6`)而不是名字——每次改动都是一次脆弱的全局替换。(这就是随笔 §X 的 design tokens 例子,做成了产品。)

同样的产品形状,别的域:**本地化 / i18n 词条表**(key 被到处引用)、**feature-flag 平台**、配置注册表、API 路由表、prompt / 模板库。

**适合(产品类型):**
- Design-system & token 管理器
- 本地化 / i18n 平台
- Feature-flag 平台
- Prompt / 模板库

*甜点区提示:* 任何被一处以上引用的值。只用一次的一次性常量不需要注册表。

### ② 产品要持续支撑什么

- "把 `color-primary` 在所有用到的地方重命名为 `color-brand`。"
- "弃用 `space-3`——用到时警告,别报错。"
- "加一个 `dark` 主题,覆盖六个 token。"
- "找出所有还在用裸 hex 的组件。"

### ③ 用我们结构的效果

| 产品操作 | Registry 模型 | 朴素(硬编码值) |
|---|---|---|
| 重命名一个 token | 改 key;`validate` 列出每个过时引用 | 对一个值字符串做全局替换;漏一个就带 bug 上线 |
| 弃用一个值 | 标 `deprecated`;`validate` 在使用处警告 | 无信号;悄悄漂移 |
| 加一个主题 | 一个按同名 key 的覆盖映射 | 手动复制每个值 |
| 审计使用 | 每处使用都是一个名字 → 可 grep、可计数 | 裸值散落,无从查找 |

主题化、"AI 帮我把裸 hex 迁走"、一份 token 使用报告——全在这之上:值住在一处,其他所有人只持有它的名字。

### ④ 我们的 prompt

```
为一个 design-token 产品搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. tokens.json 是注册表：一个 { name: { value, status } } 的映射。status 为
   active | deprecated；deprecated 的 token 带一个指向替代者的 alias。
2. 其他所有东西只按名字引用 token——绝不在已有 token 的地方内联裸值。
3. 主题住在 themes/<name>.json，是按同名 token 的覆盖映射；主题从不引入新的内联值。
4. 提供 ops.ts：addToken(name, value)、renameToken(oldName, newName) 并同时更新引用、
   deprecate(name, aliasName)。
5. 提供 validate()：每个被引用的名字都能解析到一个已定义的 token；标出任何未定义引用、
   以及任何在已有 token 的地方用了裸字面值；deprecated 的 token 必须有 alias。
6. 完成后说明：把某个颜色到处改掉改哪一个文件；重命名一个 token，validate 报什么。
```

### ⑤ 我们的 structure

```
tokens/
├── tokens.json
├── themes/
│   └── dark.json
└── useToken.ts
```

### ⑥ 我们的 manifest

`tokens.json` 是唯一源;引用只持有名字:

```json
{
  "color-brand":   { "value": "#4F46E5", "status": "active" },
  "color-primary": { "value": "#4F46E5", "status": "deprecated", "alias": "color-brand" },
  "space-4":       { "value": "16px",    "status": "active" }
}
```

```json
// themes/dark.json —— 按同名覆盖，从不写新的内联值
{ "color-brand": "#818CF8" }
```

一个组件按名字用 `color-brand`;在 `tokens.json` 里改一次值,每处使用都跟着变。没有任何组件持有 `#4F46E5`。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个被引用的名字都已定义;没有组件在已有 token 的地方硬编码裸值;每个 deprecated 的 token 都有 alias。

**2. 三问探针** —— *一个文件 / 是 / 零*:
- 把某个颜色到处改掉,改哪 **一个** 文件?(正确答案:`tokens.json`。)
- 重命名后,一次 `validate` 能找出每个过时引用吗?(正确答案:是。)
- 改一个值,会改几个 **组件** 文件?(正确答案:零。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个 design-tokens 系统"。

---

## 18. Localization Platform `registry`

*产品类型:本地化 / i18n 平台 · 字符串目录 · 内容管理。原型 ⑤ Registry。*

### ① 这个 pattern 是什么

你在建一个**本地化产品**——一个 message key 的注册表,每个 key 每种语言一条译文;app 引用 key,从不引用字面字符串。这是一个 **Registry**——key 是代码和每个译者共享的合同。做对了,"重命名一个 key"、"加一种语言"、"找未翻译的 key"都是注册表操作。做错了——app 硬编码英文字符串——翻译就得在代码库里猎捕字面值,而一次文案微调会悄悄让每条译文失同步。

**适合(产品类型):**
- 本地化 / i18n 平台
- 字符串目录
- 内容 / 文案管理

*甜点区提示:* 任何要发多语言、或文案与代码分开管理的产品;key 让译文保持附着。

### ② 产品要持续支撑什么

- "把 `cta.signup` 到处重命名为 `cta.getStarted`。"
- "加一种 `ja` 语言——从 `en` 基线填充。"
- "把 `legacy.banner` 标为弃用。"
- "列出每个缺 `de` 译文的 key。"

### ③ 用我们结构的效果

| 产品操作 | Registry 模型 | 朴素(硬编码字符串) |
|---|---|---|
| 重命名一个 key | 改 key;`validate` 列出过时引用 | 在代码里 grep 英文字符串 |
| 加一种语言 | 一个按同样 key 键控的新文件 | 没有映射;译者靠猜上下文 |
| 改基线文案 | 一条;译文被标为过时 | 悄悄失同步;译文漂移 |
| 找缺口 | `validate` 按语言报告缺失的 key | 无从知道什么没翻译 |

### ④ 我们的 prompt

```
为一个本地化 / i18n 产品搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. keys.json 是 message key 的注册表：{ key: { status, description } }。
2. 每种语言是 locales/ 下的一个文件（如 en.json、ja.json），把 key 映射到字符串。
3. app 只引用一个 key（"cta.getStarted"）；绝不在已有 key 的地方硬编码字面值。
4. status 为 active | deprecated。
5. 提供 ops.ts：addKey(key)、renameKey(oldKey, newKey) 并更新引用、addLocale(code, fillFrom)、deprecate(key)。
6. 提供 validate()：每个被引用的 key 都已定义；按语言报告缺失的译文；标出在已有 key 处的硬编码字符串。
7. 完成后说明：加一种语言你复制什么；重命名一个 key，validate 报什么。
```

### ⑤ 我们的 structure

```
i18n/
├── keys.json
├── locales/
│   ├── en.json
│   └── ja.json
└── useT.ts
```

### ⑥ 我们的 manifest

```json
// keys.json —— 注册表
{
  "cta.getStarted": { "status": "active", "description": "Primary CTA on the hero" },
  "cta.signup":     { "status": "deprecated", "alias": "cta.getStarted" }
}
```

```json
// locales/en.json —— 按同样的 key 键控，绝不按位置
{ "cta.getStarted": "Get started" }
```

每个语言文件都按 `cta.getStarted` 键控;重命名一次 key,`validate` 就找出任何还在用旧名的语言文件或组件。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个被引用的 key 都已定义;按语言报告缺失译文;已有 key 处无硬编码字符串。

**2. 三问探针** —— *key / 新文件 / 报告*:
- app 引用什么——字面字符串还是 key?(正确答案:key。)
- 加一种语言,你要动组件代码吗?(正确答案:不——加一个语言文件。)
- 未翻译的 key 能被发现吗?(正确答案:能——`validate` 报告它们。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个 i18n 系统"。

---

## 19. Feature-Flag Platform `registry`

*产品类型:feature-flag 平台 · 配置 / 设置注册表 · 实验管理。原型 ⑤ Registry。*

### ① 这个 pattern 是什么

你在建一个**feature-flag 产品**——一个命名开关的注册表,app 按名字检查它,规则按环境或分段决定每个开关的值。这是一个 **Registry**——flag 名字是跨代码库的合同。做对了,"重命名一个 flag"、"归档一个过时 flag"、"审计 flag 使用"都是注册表操作。做错了——代码检查一个字面 bool 或魔法字符串——退役一个 flag 就得 grep 字面值,而一个被重命名的 flag 会在没更新的地方悄悄走默认值。

**适合(产品类型):**
- Feature-flag 平台
- 配置 / 设置注册表
- 实验 / A-B 管理与权限

*甜点区提示:* 被许多调用点引用、随时间灰度的 flag;命名是让清理安全的关键。

### ② 产品要持续支撑什么

- "把 `new_checkout` 重命名为 `checkout_v2`。"
- "归档 `beta_banner`——它到 100% 了,保留历史。"
- "给 `dark_mode` 加一个 `staging` 覆盖。"
- "找出还在引用一个已删除 flag 的代码。"

### ③ 用我们结构的效果

| 产品操作 | Registry 模型 | 朴素(字面检查) |
|---|---|---|
| 重命名一个 flag | 改 key;`validate` 列出过时引用 | grep 一个魔法字符串;漏一个就误开关一个功能 |
| 归档一个 flag | 标 `archived`;`validate` 在残留使用处警告 | 删了它;每个检查悄悄走默认 |
| 加环境覆盖 | 一个按 flag 名字的覆盖映射 | 分叉配置;环境间漂移 |
| 审计使用 | 每个检查都是一个名字 → 可计数 | 字面值散落,无从审计 |

### ④ 我们的 prompt

```
为一个 feature-flag 产品搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. flags.json 是注册表：{ name: { type, default, status } }。status 为 active | archived。
2. app 只按名字检查一个 flag；绝不在已有 flag 的地方用字面 bool 或魔法字符串。
3. 环境覆盖住在 envs/<env>.json，是按 flag 名字的映射。
4. 提供 ops.ts：addFlag(name, default)、renameFlag(oldName, newName) 并更新引用、
   archive(name)、setOverride(env, name, value)。
5. 提供 validate()：每个被引用的 flag 都已定义；archived 的 flag 无引用；如果代码在已有 flag 处用了字面值就标出。
6. 完成后说明：退役一个 flag，validate 检查什么；按环境覆盖改哪个文件。
```

### ⑤ 我们的 structure

```
flags/
├── flags.json
├── envs/
│   └── staging.json
└── useFlag.ts
```

### ⑥ 我们的 manifest

```json
// flags.json
{
  "checkout_v2": { "type": "bool", "default": false, "status": "active" },
  "new_checkout": { "type": "bool", "default": false, "status": "archived", "alias": "checkout_v2" }
}
```

```json
// envs/staging.json —— 按 flag 名字覆盖
{ "checkout_v2": true }
```

每个调用点按名字检查 `checkout_v2`;归档旧的 `new_checkout`,`validate` 就标出任何还在引用它的代码。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 每个被引用的 flag 都已定义;archived 的 flag 无引用;已有 flag 处无字面值。

**2. 三问探针** —— *名字 / 报告 / 一个文件*:
- 代码检查什么——字面值还是 flag 名字?(正确答案:flag 名字。)
- 归档一个 flag 后,残留引用会被报告吗?(正确答案:是。)
- 在 staging 里覆盖一个 flag,改哪一个文件?(正确答案:`envs/staging.json`。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个 feature-flag 系统"。

---

## 20. Prompt / Template Library `registry`

*产品类型:prompt 库 · 模板 gallery · 片段 / 脚手架管理器。原型 ⑤ Registry。*

### ① 这个 pattern 是什么

你在建一个**模板产品**——一个命名的、可复用文本 artifact 的注册表,用户浏览、按 category 筛选、按 id 插入。这是一个 **Registry**(带一个轻量的 "featured" 排序)——id 是合同,category 是外键。做对了,"加一个模板"、"重命名一个"、"重新分类"、"featured 排序"都是注册表操作,而加一个模板不碰任何已有文件。做错了——模板在一个大数组里按位置引用——重排就断掉每个"插入模板 #3"的引用。

**适合(产品类型):**
- Prompt / 模板库
- 片段 & 脚手架管理器
- 可复用内容块库

*甜点区提示:* 会长到几十项、会被策展的库;id + category 让每个引用在集合变化时保持稳定。

### ② 产品要持续支撑什么

- "加一个 *FAQ page* 模板。"
- "把 *landing-v1* 重命名为 *landing*。"
- "弃用旧的 *pricing* 模板——保留文件。"
- "把 *onboarding* 移进 *growth* 分类;置顶 featured。"

### ③ 用我们结构的效果

| 产品操作 | Registry 模型 | 朴素(位置数组) |
|---|---|---|
| 加一个模板 | 新建一个带 frontmatter 的文件——不改任何已有文件 | 往数组里插;重编号引用 |
| 重命名 / 弃用 | 改 id/status;`validate` 找出过时引用 | position 移位;"模板 #3" 现在错了 |
| 重新分类 | 改 `category` 外键 | 手动在数组里重打标签 |
| Featured 排序 | 在 `featuredOrder` 里重排 id | featured 列表里 position 漂移 |

### ④ 我们的 prompt

```
为一个模板 / prompt 库搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个模板是 templates/ 下的 markdown 文件，frontmatter 含 { id, title, category, status, featured }；
   正文是模板内容。
2. categories.json 是分类的注册表 { id, name, order }。
3. manifest.json 存 featuredOrder（id）和 defaultSort。
4. 一切按 id 引用模板、按 id（一个外键）引用分类；绝不按数组位置。
5. status 为 published | draft；draft 模板隐藏但文件保留。
6. 提供 ops.ts：addTemplate(id, file)、rename(oldId, newId)、deprecate(id)、recategorize(id, categoryId)。
7. 提供 validate()：模板 id 唯一；每个 category id 在 categories.json 里存在；每个 featuredOrder id 存在。
8. 完成后说明：加一个模板改哪些已有文件；重排 featured 改哪一行。
```

### ⑤ 我们的 structure

```
template-gallery/
├── manifest.json
├── categories.json
├── templates/
│   ├── landing-prompt.md
│   └── pricing-prompt.md
└── TemplateGallery.tsx
```

### ⑥ 我们的 manifest

```
// templates/landing-prompt.md —— 自描述的 frontmatter
---
id: landing-prompt
title: Landing Page Prompt
category: marketing
status: published
featured: true
---
为一个 marketing landing page 搭建数据层...（模板正文）
```

```json
// manifest.json —— 只存策展状态，从不存内容
{ "featuredOrder": ["landing-prompt", "pricing-prompt"], "defaultSort": "category" }
```

新建 `faq-prompt.md` 带它的 frontmatter,它就自动出现在它的分类下——不改任何已有文件,因为没有东西按位置索引模板。

### ⑦ 你的 agent 怎么做 eval

**1. 跑 `validate()`** —— 模板 id 唯一;每个 `category` 在 `categories.json` 里存在;每个 `featuredOrder` id 存在。

**2. 三问探针** —— *不 / id / 一行*:
- 加一个模板,会改任何已有文件吗?(正确答案:不。)
- "featured" 引用什么——位置还是 id?(正确答案:id。)
- 重排 featured,改哪一行?(正确答案:`featuredOrder`。)

**3. 用 7 分 rubric 打分**([Prompt 有效性验证协议](./PROMPT_VALIDATION.md))对比朴素的"给我做个模板 gallery"。

---

## Universal Constraint Prompt

把这段前置到任何生成前,不管什么原型,都把模型偏向一个可编辑的结构:

```
写代码前，先判定 artifact 的形状（sequence / tree / graph / grid / registry），先设计它的数据模型。

不可妥协项：
- 把频繁编辑的内容隔离到独立文件；渲染器读 manifest，什么都不硬编码。
- 给每个对象一个稳定 string id。绝不把 identity 编码成 position、数组下标或 path 字符串。
- 把顺序 / 状态 / 接线放进 manifest；把内容放进单元文件。
- 提供操作词汇（move / hide / connect / rename …）作为函数，而不是零散的文件编辑。
- 提供 validate() 检查引用完整性（id 唯一、引用可解析）。
- 完成后，针对每个可能的未来编辑，说明改哪一个文件或哪一行 manifest。
```

---

## Refactoring an Existing Project Prompt

对一个已经存在、但改起来很痛的 artifact:

```
这个 artifact 被反复编辑，但每次改动都很危险。在不改变它渲染输出的前提下，把它重构成一个可编辑的数据模型。

1. 判定它的形状：sequence、tree、graph、grid，还是 registry。
2. 找出 identity 被编码成 position / 下标 / path 的地方——那是问题根源。
3. 把内容抽到每单元一个文件；引入一个用稳定 string id 存 顺序 / 状态 / 接线 的 manifest。
4. 用操作词汇 + 一个做引用完整性的 validate() 替换原地编辑。
5. 拿一个有代表性的编辑做 before/after：它以前碰几个文件、现在碰几个。
```
