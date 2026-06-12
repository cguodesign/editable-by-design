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

This protocol — align on structure, consent before execution, verify after each step — is what [Humorphism](https://humorphism.com/)'s Align, Consent, and Verify foundations describe. We arrived at the same place from the engineering side.

---

## What's in This Repo

### 📄 Essay
**[Agreeing on Data Structures](./DATA_STRUCTURE_AS_PROTOCOL_EN.md)** · [中文版](./DATA_STRUCTURE_AS_PROTOCOL.md)

How a throwaway decision to split slides into separate files turned into a broader insight about human-AI collaboration. Covers the algorithm analysis, scale scenarios, the Humorphism connection (Align / Consent / Verify), and implications for AI coding agent developers and designers.

### 🗂 UI Patterns Gallery
**[25 Editable UI Patterns](./UI_PATTERNS_GALLERY_EN.md)** · [中文版](./UI_PATTERNS_GALLERY.md)

25 common UI patterns — landing pages, onboarding flows, pricing pages, dashboards, and more — each with:
- File structure designed for AI-agent editing
- `manifest.json` example with `user_seen_id` / `primary_key` / `file_path` explicitly mapped
- 3-dimension evaluation (human edits / algorithm edits / model reads) specific to that pattern
- Ready-to-copy Claude Code prompt in English and Chinese

### 🧪 Prompt Validation Protocol
**[Testing Whether Structured Prompts Work](./PROMPT_VALIDATION_EN.md)** · [中文版](./PROMPT_VALIDATION.md)

A 7-point rubric and 5 test scenarios for measuring whether structured prompts actually produce more maintainable code than naive prompts — across different models.

---

## Quick Start

Copy a prompt from the [Gallery](./UI_PATTERNS_GALLERY_EN.md) into Claude Code. The prompts are designed to produce structures that satisfy all three editability dimensions from the start.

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

这套协议——对齐结构、执行前获取同意、每步之后验证——就是 [Humorphism](https://humorphism.com/) 的 Align、Consent、Verify 基础在描述的事。我们从工程实践的方向，走到了同一个地方。

---

## 内容

### 📄 Essay
**[约定数据结构的重要性（英文）](./DATA_STRUCTURE_AS_PROTOCOL_EN.md)** · [中文版](./DATA_STRUCTURE_AS_PROTOCOL.md)

从一个「顺手」的决定说起——把 slides 拆成独立文件——到一个关于人机协作的更大洞察。涵盖算法分析、规模场景、Humorphism 连接（Align / Consent / Verify）、以及对 AI Coding Agent 开发者和设计师的启示。

### 🗂 UI 结构设计 Gallery
**[25 个可编辑 UI Pattern（英文）](./UI_PATTERNS_GALLERY_EN.md)** · [中文版](./UI_PATTERNS_GALLERY.md)

25 个常见 UI 场景——落地页、onboarding 流程、定价页、看板等——每个都包含：
- 为 AI agent 编辑设计的文件结构
- 明确标注 `user_seen_id` / `primary_key` / `file_path` 的 manifest.json 示例
- 针对该 pattern 具体设计选择的三维评估（人改 / 算法改 / 模型读）
- 可直接复制使用的 Claude Code prompt（中英双版）

### 🧪 Prompt 有效性验证
**[测试结构化 Prompt 是否有效（英文）](./PROMPT_VALIDATION_EN.md)** · [中文版](./PROMPT_VALIDATION.md)

7 分制评分标准 + 5 个测试场景，用于验证结构化 prompt 在不同模型上，是否真的比朴素 prompt 产出更可维护的代码结构。

---

## 快速开始

从 [Gallery](./UI_PATTERNS_GALLERY_EN.md) 里复制一个 prompt，粘贴进 Claude Code。这些 prompt 的设计目标是从一开始就产出满足三个可编辑维度的结构。
