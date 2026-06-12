# Prompt 有效性验证

> **目标：** 验证 UI_PATTERNS_GALLERY.md 里的结构化 prompt，在当前主流模型上是否真的能产出更好的、更易维护的代码结构——相比于朴素 prompt。
>
> **这不是单元测试。** 这是一套评分协议：给模型出题，用 rubric 打分，记录结果，形成对当前模型能力边界的直觉。

---

## 一、核心问题

> 用结构化 prompt（要求 manifest + 稳定 id + ops + validate）生成的代码，是否真的比朴素 prompt 更容易被 AI agent 后续修改？

这个问题有两层：

1. **生成质量**：模型有没有按 prompt 要求创建 manifest、独立文件、稳定 id？
2. **可维护性**：生成的结构，agent 后续真的能精确修改吗？

本文档聚焦第一层（生成质量）。第二层需要额外的后续测试。

---

## 二、评分标准（Rubric）

对模型生成的代码打 0–7 分：

| # | 检查项 | 满足 |
|---|--------|------|
| 1 | 创建了 `manifest.json` 或等效的顺序/状态管理文件 | ☐ |
| 2 | 经常被编辑的内容拆成独立文件（md/json），而不是硬编码在组件里 | ☐ |
| 3 | 每个对象有稳定 string id，不用数组 index 或视觉位置作为引用 | ☐ |
| 4 | 渲染组件从 manifest 读取内容，而不是内部硬编码 | ☐ |
| 5 | 提供了 ops/helper 函数（move/hide/show，至少 2 个）| ☐ |
| 6 | 提供了 validate 函数，检查 id 唯一和文件引用有效 | ☐ |
| 7 | 完成后说明了"如何修改某个具体内容"应改哪个文件 | ☐ |

**评分解读：**
- **0–2**：基本未理解结构化意图，输出的是一次性组件
- **3–4**：部分遵守，有 manifest 或独立文件，但 id/validate 缺失
- **5–6**：基本有效，结构正确，细节有遗漏
- **7**：完全按照模式，可直接用于长期维护

---

## 三、测试方法

### 每个测试场景的流程

```
1. 用朴素 prompt 请求模型生成 UI → 按 rubric 打分 → 记录
2. 用结构化 prompt 请求同一模型生成同一 UI → 按 rubric 打分 → 记录
3. 对比得分，记录关键差异
```

**注意事项：**
- 同一场景用同一模型，不要换模型对比
- 每次测试新开对话（不要在同一 context 里）
- 朴素 prompt 和结构化 prompt 都不要提前解释意图

---

## 四、五个测试场景

---

### 场景 1：Marketing Landing Page

**朴素 Prompt：**
```
请用 Next.js 和 Tailwind 做一个 SaaS 产品的 landing page。
包含 hero、功能介绍、客户评价、FAQ、CTA 几个 section。
```

**结构化 Prompt：**
```
请实现一个 marketing landing page。

这不是一次性 demo。这个页面后续会被 designer 和 AI agent 反复编辑，请先设计文件结构，而不是把所有内容写进一个组件。

要求：
1. 把页面拆成独立的 section，每个 section 一个 md 文件（hero、problem、solution、social-proof、faq）
2. 创建 landing/manifest.json，管理 section id、file 路径、status（visible/hidden）和 sequence 数组
3. 每个 section 有稳定 string id，不用数组 index 或位置作为引用
4. hidden section 保留文件和 metadata，只是不出现在 sequence 里渲染
5. LandingPage.tsx 只读取 manifest，按 sequence 顺序渲染对应 md 内容
6. 提供 ops.ts：moveSection(id, afterId)、hideSection(id)、showSection(id)、validateManifest()
7. validateManifest 检查：id 唯一、文件存在、sequence 里的 id 都在 sections 里
8. 完成后说明：如果我要修改 hero 文案，应该改哪个文件
```

**关注点：**
- 朴素版本通常会生成 `LandingPage.tsx` 里有一个 `sections = [...]` 数组
- 结构化版本应该产出 manifest.json + 独立 md 文件
- 最容易被跳过的：validate 函数

---

### 场景 2：Onboarding Flow

**朴素 Prompt：**
```
请实现一个 SaaS 产品的新用户 onboarding 流程，包含 5 个步骤：欢迎、连接账号、邀请团队、配置偏好、完成。
```

**结构化 Prompt：**
```
请实现一个 onboarding flow，每一步可单独编辑和控制。

要求：
1. 每个 step 的说明文案是 steps/ 下独立 markdown 文件
2. manifest.json 管理 steps 对象（包含 id、file、status、required）和 sequence 数组
3. sequence 数组只包含当前激活的 step id，隐藏的 step 不进入 sequence
4. 用户完成状态存在 runtime state（useState），不要写回 manifest
5. 每个 step 有稳定 string id，不用数组位置
6. OnboardingFlow.tsx 按 sequence 渲染步骤，显示进度条
7. 提供 moveStep(id, afterId)、hideStep(id)、showStep(id)、validateOnboarding()
8. validateOnboarding 检查：sequence 里每个 id 都在 steps 里存在、required step 不能被 hide
9. 完成后说明：要针对企业用户增加一个"团队配置"step，需要改哪些文件
```

**关注点：**
- 朴素版本几乎一定会把 steps 写成 `const steps = [...]` 数组在组件里
- 结构化版本要验证：runtime state（完成状态）是否和 manifest（step 定义）正确分离
- 容易出错：required 约束的 validate

---

### 场景 3：Pricing Page

**朴素 Prompt：**
```
请做一个 SaaS 定价页，有 Starter、Pro、Enterprise 三个 plan，支持月付/年付切换，Pro plan 高亮。
```

**结构化 Prompt：**
```
请实现一个 pricing page，重点是让定价内容后续容易被修改。

要求：
1. 每个 plan 是 plans/ 下独立 json 文件，包含 id、name、status、highlighted、price（monthly/yearly）、features 数组
2. 所有 feature 统一定义在 features.json（id、label），plan 只引用 feature id
3. manifest.json 管理 planOrder、billingModes、defaultBillingMode
4. highlighted 是 plan 的字段，不要在布局里写死"第二个 plan 高亮"
5. status=hidden 的 plan 不渲染，保留文件
6. PricingPage.tsx 读取 manifest 和 plan 文件渲染，支持月付/年付切换
7. 提供 updatePrice(planId, billingMode, price)、movePlan(id, afterId)、validatePricing()
8. validatePricing 检查：plan id 唯一、plan 引用的 feature id 在 features.json 里存在
9. 完成后说明：要调整 pro plan 的年付价格，改哪个文件的哪个字段
```

**关注点：**
- `highlighted` 是否作为数据字段，而不是 `plans[1]` 这样的位置逻辑
- features 是否有独立文件（间接引用），还是直接写在每个 plan 里（重复）
- validate 是否检查了 feature 引用的完整性（外键约束）

---

### 场景 4：FAQ Section

**朴素 Prompt：**
```
请做一个 FAQ 页面，包含计费、账号、安全三个 topic，每个 topic 下 3-4 个问题。
```

**结构化 Prompt：**
```
请实现一个 FAQ organism，问题按 topic 组织，方便后续独立维护。

要求：
1. 每个 topic 是 topics/ 下独立 json 文件，包含 id、title、items 数组
2. 每个 item 包含 id、question、answer、status 字段
3. manifest.json 管理 topicOrder 数组
4. 每个 item 有稳定 string id，不用数组 index
5. status=hidden 的 item 不渲染，保留在文件里
6. FAQSection.tsx 读取 topic 文件渲染，支持展开/收起
7. 提供 moveFAQItem(topicId, itemId, afterItemId)、hideFAQItem(topicId, itemId)、validateFAQ()
8. validateFAQ 检查：所有 item id 在全局唯一（跨 topic）、status 值合法
9. 完成后说明：要隐藏"计费"topic 下某个过期的问题，改哪个文件的哪个字段
```

**关注点：**
- 嵌套结构（topic > items）是否正确处理，item 的 id 是否独立于 topic
- 全局 id 唯一性检查（跨 topic 检查）比单文件检查更难，观察模型是否实现
- `moveFAQItem` 的接口设计（需要 topicId + itemId）是否正确

---

### 场景 5：Blog Index

**朴素 Prompt：**
```
请做一个博客列表页，展示文章卡片，支持按 tag 筛选，有 featured 文章置顶。
```

**结构化 Prompt：**
```
请实现一个 blog index page，作为长期内容系统来设计。

要求：
1. 每篇文章是 posts/ 下独立 mdx 文件，frontmatter 包含 id、title、author、status、tags、featured、date
2. manifest.json 管理 featuredOrder 数组和 defaultSort 策略（"date-desc"）
3. authors 统一放在 authors.json（id、name、avatar）
4. BlogIndexPage 读取所有 post 的 frontmatter，按 status=published 过滤，按 defaultSort 排序
5. featured 文章固定显示在顶部，顺序由 manifest.featuredOrder 决定
6. draft 文章不出现在列表，保留文件
7. 提供 validateBlogPosts()：检查 id 唯一、author 字段引用的 id 在 authors.json 里存在、featured 引用有效
8. 完成后说明：写一篇新文章，需要创建或修改哪些文件
```

**关注点：**
- frontmatter 是否作为数据层（而不是在组件里硬编码文章数据）
- authors 是否抽离成独立文件（避免重复存储 author 信息）
- featured 逻辑是否数据驱动（manifest.featuredOrder），而不是组件里的条件判断

---

## 五、测试记录表

复制这个表格，每次测试后填写一行：

| 日期 | 模型 | 场景 | 朴素得分 /7 | 结构化得分 /7 | 差值 | 最常缺失项 | 备注 |
|------|------|------|------------|--------------|------|-----------|------|
| | claude-sonnet-4-6 | Landing Page | | | | | |
| | claude-sonnet-4-6 | Onboarding | | | | | |
| | claude-sonnet-4-6 | Pricing | | | | | |
| | claude-sonnet-4-6 | FAQ | | | | | |
| | claude-sonnet-4-6 | Blog | | | | | |
| | gpt-4o | Landing Page | | | | | |
| | gpt-4o | Onboarding | | | | | |
| | gpt-4o | Pricing | | | | | |
| | gpt-4o | FAQ | | | | | |
| | gpt-4o | Blog | | | | | |
| | claude-haiku-4-5 | Landing Page | | | | | |

---

## 六、初步假设

根据对当前模型能力的直觉，预测如下（测试后对比）：

**Claude Sonnet / Opus：**
- 结构化 prompt 得分预期：5–7
- 最可能跳过：validate 函数的外键检查（全局 id 唯一性）
- 最容易做到：manifest.json + 独立文件

**GPT-4o：**
- 结构化 prompt 得分预期：3–5
- 最可能跳过：validate、ops 函数
- 最常见失败模式：生成一个大组件，顶部放一个 `const sections = [...]` 数组（「伪分离」）

**Claude Haiku / GPT-4o-mini：**
- 结构化 prompt 得分预期：1–3
- 通常直接忽略结构要求，生成最简单的可工作版本

**最难遵守的要求（所有模型）：**
1. validate 函数（第 6 项）：最常被跳过
2. 说明"改哪个文件"（第 7 项）：经常只有泛泛描述，没有具体文件名
3. id 不用 index（第 3 项）：模型有时会用 `id: index` 这样的写法

**「伪分离」陷阱：**
部分模型会生成看起来有结构但实际没有的代码：
```typescript
// 看起来分离了，实际上 id 就是数组 index
const sections = [
  { id: 0, title: "Hero", content: "..." },
  { id: 1, title: "Problem", content: "..." },
]
```
这是最常见的失败模式，打分时注意识别。

---

## 七、如何运行测试

1. 打开你要测试的模型（Claude.ai、ChatGPT 等）
2. 新建对话
3. 粘贴「朴素 Prompt」，等待完整回复
4. 按 rubric 逐条检查，记录得分
5. 新建对话（同一模型）
6. 粘贴「结构化 Prompt」，等待完整回复
7. 按 rubric 逐条检查，记录得分
8. 填写记录表

**评分时的实际操作：**
- 打开模型生成的代码
- 逐条检查 rubric 的 7 项
- 不确定某项是否满足时，保守给分（记 0）
- 在备注里记录关键发现（比如「有 manifest 但 id 用了整数」）

---

## 八、结论框架

测试完成后，预期可以回答：

**Q1：这些 prompt 值得用吗？**
如果结构化 prompt 在 Claude Sonnet 上得分 ≥ 5，朴素 prompt ≤ 2，答案是：对能力强的模型值得，弱模型效果有限。

**Q2：哪些要求在 prompt 里写了也没用？**
如果 validate（第 6 项）在所有模型上得分都很低，说明这个要求需要另一种方式强制执行（比如通过代码 review 或 CI）。

**Q3：最值得投入的是哪条要求？**
对比 7 项的平均得分，得分最低的项就是最值得深入研究的瓶颈。

---

*这份文档是起点，不是终点。测试结果会改变我们对这些 prompt 的认知。*
