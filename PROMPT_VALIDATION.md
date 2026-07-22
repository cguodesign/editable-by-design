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

每个结构原型一个(sequence / tree / graph / grid / registry),都取自 gallery 里的一个产品类型。合起来覆盖协议要防的每一种崩坏方式。

---

### 场景 1：Slide Maker（Sequence）

**朴素 Prompt：**
```
用 React 做一个 slide-deck 编辑器，用户能加页、重排、演示。
```

**结构化 Prompt：**
```
为一个 slide-making 产品搭建数据层，让一份 deck 在多轮编辑里对用户和 AI agent 都保持可编辑。

要求：
1. 每页是 content/slides/ 下的独立 markdown 文件（如 01-title.md）。
2. order.json 掌管顺序：一个 { id, file, status } 的数组——id 是稳定字符串，绝不是 position 或文件名编号。
3. status 为 visible | hidden；hidden 的页保留文件——隐藏不是删除。
4. Deck.tsx 读 order.json 按顺序渲染；不硬编码任何顺序或内容。
5. 提供 ops.ts：moveAfter(id, afterId)、swap(idA, idB)、hide(id)、show(id)、insert(id, file, afterId)。
6. 提供 validate()：id 唯一、每个 file 存在、操作引用的每个 afterId 都存在。
7. 完成后说明：重排改哪个文件；改某一页改哪个文件。
```

**关注点：**
- 朴素版本通常在组件里写一个 `const slides = [...]` 数组——position 即 identity
- 结构化版本应产出 order.json + 独立的每页文件
- 最容易被跳过的：validate;以及用数组 index 当 id

---

### 场景 2：Doc / Notes App（Tree）

**朴素 Prompt：**
```
做一个 notes app，页面能包含子页面，侧边栏显示这棵树。
```

**结构化 Prompt：**
```
为一个嵌套文档产品（页面套页面）搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个节点是 nodes/ 下的独立 markdown 文件。
2. tree.json 掌管层级：一个 nodes 映射 { file, children: string[], status } 加一个 root 数组。
   一个节点的 parent 由「谁的 children 包含它」隐含决定。
3. id 是稳定字符串；展示路径（Account > Billing）在渲染时沿 parent 走出来，从不存储。
4. status 为 visible | hidden；隐藏一个分支保留它的文件和子节点。
5. DocTree.tsx 读 tree.json 并遍历；不硬编码任何路径或嵌套。
6. 提供 ops.ts：moveNode(id, newParentId, afterId)、reorder(parentId, orderedIds)、promote(id)、hide(id)。
7. 提供 validate()：任何 children[] 里的每个 id 都是存在的节点；没有节点是自己的祖先（无环）；
   每个非根节点恰好出现在一个 children[] 里。
8. 完成后说明：把一节移到另一页下，改哪个文件。
```

**关注点：**
- 朴素版本把 path 当 identity，或把嵌套写死进组件
- 结构化版本把路径算出来（从不存储）；最难的是 validate 里的无环 / 单 parent 检查
- 最容易被跳过的：无环和单 parent 校验

---

### 场景 3：Automation Builder（Graph）

**朴素 Prompt：**
```
做一个 workflow 自动化 builder，用户在画布上把 trigger 和 action 步骤连起来。
```

**结构化 Prompt：**
```
为一个自动化 / workflow 产品搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每个节点是 nodes/ 下的独立文件，存它的 type 和 config。
2. graph.json 掌管接线：一个 nodes 的 id 数组和一个 edges 的 { from, to, label } 数组——
   from/to 是节点 id，绝不是下标。
3. id 是稳定字符串；增删节点从不重编号任何东西。
4. status 为 enabled | disabled；禁用一个节点保留它的边。
5. 运行器读 graph.json 遍历边；不硬编码任何顺序。
6. 提供 ops.ts：addNode(id, file)、connect(fromId, toId, label)、disconnect、rewire(fromId, newToId)、disable(id)。
7. 提供 validate()：每条边的 from 和 to 都是存在的节点（无悬空边）；无孤立节点；每个节点从触发器可达。
8. 完成后说明：在两个节点之间插一步，改哪些边。
```

**关注点：**
- 朴素版本从一个数组从上往下跑步骤、用下标连边
- 结构化版本让边引用 id;validate 抓到悬空边——这组里最清晰的外键测试
- 最容易被跳过的：悬空边 / 可达性检查

---

### 场景 4：Project Tracker（Grid）

**朴素 Prompt：**
```
做一个 kanban 看板，卡片在 Todo / Doing / Done 列间移动。
```

**结构化 Prompt：**
```
为一个项目追踪产品（卡片在列里）搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. 每张卡是 cards/ 下的独立 markdown 文件。
2. board.json 掌管两个轴：一个 columns 数组 { id, label, status } 和一个 cards 映射 { file, column, order }——
   column 是列 id，order 是卡在列内的位置。
3. 卡 id 和列 id 都是稳定字符串；绝不用行 / 列的数字位置来寻址卡或单元格。
4. status 为 visible | archived；归档一列保留它的卡和它们的列 id。
5. Board.tsx 读 board.json；不硬编码任何列或卡的位置。
6. 提供 ops.ts：moveCard(id, toColumnId, afterId)、addColumn(id, label)、reorderColumns(orderedIds)、archiveColumn(id)。
7. 提供 validate()：每个 card.column 都在 columns 里；列 id 唯一;卡 id 唯一。
8. 完成后说明：在两列之间加一列，任何卡值会挪吗。
```

**关注点：**
- 朴素版本按 (行号, 列号) 键控卡 / 单元格，插一列就把数据挪位
- 结构化版本让一张卡按 id 命名它的列，加一列不挪任何卡
- 最容易被跳过的：`card.column` 外键检查

---

### 场景 5：Design-System Tokens（Registry）

**朴素 Prompt：**
```
做一个 design-tokens 系统，管颜色和间距，让组件能用。
```

**结构化 Prompt：**
```
为一个 design-token 产品搭建数据层，让它对用户和 AI agent 都保持可编辑。

要求：
1. tokens.json 是注册表：一个 { name: { value, status } } 的映射。status 为 active | deprecated；
   deprecated 的 token 带一个指向替代者的 alias。
2. 其他所有东西只按名字引用 token——绝不在已有 token 的地方内联裸值。
3. 主题住在 themes/<name>.json，是按同名 token 的覆盖映射；主题从不引入新的内联值。
4. 提供 ops.ts：addToken(name, value)、renameToken(oldName, newName) 并同时更新引用、deprecate(name, aliasName)。
5. 提供 validate()：每个被引用的名字都能解析到一个已定义 token；标出任何未定义引用、以及任何在已有 token 处用了裸字面值；
   deprecated 的 token 必须有 alias。
6. 完成后说明：把某个颜色到处改掉，改哪一个文件。
```

**关注点：**
- 朴素版本在组件里硬编码 hex/px 值——没有注册表
- 结构化版本把每个值在 tokens.json 里只放一次、按名字引用;validate 标出裸字面值
- 最容易被跳过的：裸字面值检测、以及要求 deprecated token 有 alias

---

## 五、测试记录表

复制这个表格，每次测试后填写一行：

| 日期 | 模型 | 场景 | 朴素得分 /7 | 结构化得分 /7 | 差值 | 最常缺失项 | 备注 |
|------|------|------|------------|--------------|------|-----------|------|
| | claude-sonnet-4-6 | Slide Maker（Sequence） | | | | | |
| | claude-sonnet-4-6 | Doc App（Tree） | | | | | |
| | claude-sonnet-4-6 | Automation（Graph） | | | | | |
| | claude-sonnet-4-6 | Tracker（Grid） | | | | | |
| | claude-sonnet-4-6 | Tokens（Registry） | | | | | |
| | gpt-4o | Slide Maker（Sequence） | | | | | |
| | gpt-4o | Doc App（Tree） | | | | | |
| | gpt-4o | Automation（Graph） | | | | | |
| | gpt-4o | Tracker（Grid） | | | | | |
| | gpt-4o | Tokens（Registry） | | | | | |
| | claude-haiku-4-5 | Slide Maker（Sequence） | | | | | |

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
