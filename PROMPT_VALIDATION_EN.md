# Prompt Effectiveness Validation

> **Goal:** Validate whether the structured prompts in `UI_PATTERNS_GALLERY_EN.md` actually produce better, more maintainable code structures with current leading models — compared to naive prompts.
>
> **This is not a unit test.** This is a scoring protocol: give the model a task, score with a rubric, record results, and build intuition for current model capability boundaries.

---

## I. The Core Question

> Does code generated with structured prompts (requiring manifest + stable ids + ops + validate) actually end up easier for an AI agent to modify afterward than code from naive prompts?

This question has two layers:

1. **Generation quality**: Did the model follow the prompt requirements and create a manifest, independent files, and stable ids?
2. **Maintainability**: Can an agent actually make precise edits to the generated structure afterward?

This document focuses on layer one (generation quality). Layer two requires additional follow-up testing.

---

## II. Scoring Rubric

Score the model's generated code from 0–7:

| # | Check | Met |
|---|-------|-----|
| 1 | Created `manifest.json` or equivalent order/state management file | ☐ |
| 2 | Frequently-edited content split into independent files (md/json), not hardcoded in the component | ☐ |
| 3 | Each object has a stable string id — not an array index or visual position | ☐ |
| 4 | Rendering component reads from manifest rather than internally hardcoding content | ☐ |
| 5 | Provides ops/helper functions (move/hide/show — at least 2) | ☐ |
| 6 | Provides a validate function that checks id uniqueness and referential integrity of file references | ☐ |
| 7 | After completion, explains "which file to edit" for specific content changes | ☐ |

**Score interpretation:**
- **0–2**: Failed to understand structural intent; output is a one-off component
- **3–4**: Partial compliance — has manifest or independent files, but id/validate missing
- **5–6**: Mostly effective — structure correct, some details missing
- **7**: Full compliance — directly usable for long-term maintenance

---

## III. Test Methodology

### Process for each test scenario

```
1. Use naive prompt to ask model to generate UI → score with rubric → record
2. Use structured prompt to ask same model for same UI → score with rubric → record
3. Compare scores, record key differences
```

**Important notes:**
- Same scenario, same model — don't switch models to compare
- Start a new conversation for each test (don't continue in the same context)
- Don't explain intent before either the naive or structured prompt

---

## IV. Five Test Scenarios

One per structural archetype (sequence / tree / graph / grid / registry), each a product class from the gallery. Together they exercise every failure mode the protocol guards against.

---

### Scenario 1: Slide Maker (Sequence)

**Naive Prompt:**
```
Build a slide-deck editor in React where users can add slides, reorder them, and present.
```

**Structured Prompt:**
```
Build the data layer for a slide-making product, so a deck stays editable by users and
AI agents over many turns.

Requirements:
1. Each slide is an independent markdown file under content/slides/ (e.g. 01-title.md).
2. order.json owns the sequence: an array of { id, file, status } — id is a stable string,
   never a position or the filename number.
3. status is visible | hidden; hidden slides keep their file — hiding is not deleting.
4. Deck.tsx reads order.json and renders in sequence; it hardcodes no order or content.
5. Provide ops.ts: moveAfter(id, afterId), swap(idA, idB), hide(id), show(id),
   insert(id, file, afterId).
6. Provide validate(): ids unique, every file exists, every afterId an op references exists.
7. After completion, explain: to reorder, which file changes; to edit one slide, which file?
```

**What to look for:**
- Naive version typically writes a `const slides = [...]` array inside the component — position is identity
- Structured version should produce order.json + independent slide files
- Most commonly skipped: validate; and using the array index as the id

---

### Scenario 2: Doc / Notes App (Tree)

**Naive Prompt:**
```
Build a notes app where pages can contain sub-pages, with a sidebar showing the tree.
```

**Structured Prompt:**
```
Build the data layer for a nested-document product (pages within pages), editable by
users and AI agents.

Requirements:
1. Each node is an independent markdown file under nodes/.
2. tree.json owns the hierarchy: a nodes map of { file, children: string[], status } plus a
   root array. A node's parent is implied by whose children it is in.
3. id is a stable string; the displayed path (Account > Billing) is derived by walking
   parents at render time, never stored.
4. status is visible | hidden; hiding a branch keeps its files and children.
5. DocTree.tsx reads tree.json and walks it; it hardcodes no path or nesting.
6. Provide ops.ts: moveNode(id, newParentId, afterId), reorder(parentId, orderedIds),
   promote(id), hide(id).
7. Provide validate(): every child id exists as a node; no node is its own ancestor (no
   cycles); every non-root node appears in exactly one children[].
8. After completion, explain: to move a section under another page, which file changes?
```

**What to look for:**
- Naive version stores the path as identity, or bakes the nesting into the component
- Structured version derives the path (never stores it); the hard part is the no-cycle / single-parent check in validate
- Most commonly skipped: cycle and single-parent validation

---

### Scenario 3: Automation Builder (Graph)

**Naive Prompt:**
```
Build a workflow automation builder where users connect trigger and action steps on a canvas.
```

**Structured Prompt:**
```
Build the data layer for an automation / workflow product, editable by users and AI agents.

Requirements:
1. Each node is an independent file under nodes/ holding its type and config.
2. graph.json owns the wiring: a nodes array of ids and an edges array of
   { from, to, label } — from/to are node ids, never indices.
3. id is a stable string; adding or removing nodes never renumbers anything.
4. status is enabled | disabled; disabling a node keeps its edges.
5. The runner reads graph.json and traverses edges; it hardcodes no order.
6. Provide ops.ts: addNode(id, file), connect(fromId, toId, label), disconnect,
   rewire(fromId, newToId), disable(id).
7. Provide validate(): every edge.from and edge.to is a defined node (no dangling edges);
   no orphan nodes; every node reachable from a trigger.
8. After completion, explain: to insert a step between two nodes, which edges change?
```

**What to look for:**
- Naive version runs steps top-down from an array and wires edges by index
- Structured version has edges reference ids; validate catches dangling edges — the clearest foreign-key test in the set
- Most commonly skipped: the dangling-edge / reachability check

---

### Scenario 4: Project Tracker (Grid)

**Naive Prompt:**
```
Build a kanban board where cards move across Todo / Doing / Done columns.
```

**Structured Prompt:**
```
Build the data layer for a project-tracker product (cards in columns), editable by users
and AI agents.

Requirements:
1. Each card is an independent markdown file under cards/.
2. board.json owns the axes: a columns array of { id, label, status } and a cards map of
   { file, column, order } — column is a column id, order is the card's slot within it.
3. Card ids and column ids are stable strings; never address a card or cell by numeric
   row/column position.
4. status is visible | archived; archiving a column keeps its cards and their column id.
5. Board.tsx reads board.json; it hardcodes no column or card position.
6. Provide ops.ts: moveCard(id, toColumnId, afterId), addColumn(id, label),
   reorderColumns(orderedIds), archiveColumn(id).
7. Provide validate(): every card.column exists in columns; column ids unique; card ids unique.
8. After completion, explain: to add a column between two others, do any card values move?
```

**What to look for:**
- Naive version keys a card/cell by (rowIndex, colIndex), so inserting a column shifts data
- Structured version has a card name its column by id, so adding a column moves no card
- Most commonly skipped: the `card.column` foreign-key check

---

### Scenario 5: Design-System Tokens (Registry)

**Naive Prompt:**
```
Build a design-tokens system for colors and spacing that components can use.
```

**Structured Prompt:**
```
Build the data layer for a design-token product, editable by users and AI agents.

Requirements:
1. tokens.json is the registry: a map of { name: { value, status } }. status is
   active | deprecated; a deprecated token carries an alias pointing at its replacement.
2. Everything else references a token by name only — never inline a raw value where a
   token exists.
3. Themes live in themes/<name>.json as override maps keyed by the same names; a theme
   introduces no new inline value.
4. Provide ops.ts: addToken(name, value), renameToken(oldName, newName) that also updates
   references, deprecate(name, aliasName).
5. Provide validate(): every referenced name resolves to a defined token; flag any
   undefined reference and any raw literal used where a token exists; deprecated tokens
   must have an alias.
6. After completion, explain: to change a color everywhere, which one file?
```

**What to look for:**
- Naive version hardcodes hex/px values in components — no registry
- Structured version keeps each value once in tokens.json and references it by name; validate flags raw literals
- Most commonly skipped: raw-literal detection, and requiring an alias on deprecated tokens

---

## V. Results Recording Table

Copy this table and fill in one row after each test:

| Date | Model | Scenario | Naive Score /7 | Structured Score /7 | Delta | Most Commonly Missing | Notes |
|------|-------|----------|---------------|---------------------|-------|----------------------|-------|
| | claude-sonnet-4-6 | Slide Maker (Sequence) | | | | | |
| | claude-sonnet-4-6 | Doc App (Tree) | | | | | |
| | claude-sonnet-4-6 | Automation (Graph) | | | | | |
| | claude-sonnet-4-6 | Tracker (Grid) | | | | | |
| | claude-sonnet-4-6 | Tokens (Registry) | | | | | |
| | gpt-4o | Slide Maker (Sequence) | | | | | |
| | gpt-4o | Doc App (Tree) | | | | | |
| | gpt-4o | Automation (Graph) | | | | | |
| | gpt-4o | Tracker (Grid) | | | | | |
| | gpt-4o | Tokens (Registry) | | | | | |
| | claude-haiku-4-5 | Slide Maker (Sequence) | | | | | |

---

## VI. Initial Hypotheses

Based on intuition about current model capabilities, predicted results (compare after testing):

**Claude Sonnet / Opus:**
- Structured prompt expected score: 5–7
- Most likely to skip: validate function's foreign key check (global id uniqueness)
- Easiest to get right: manifest.json + independent files

**GPT-4o:**
- Structured prompt expected score: 3–5
- Most likely to skip: validate, ops functions
- Most common failure mode: generates a large component with a `const sections = [...]` array at the top ("pseudo-separation")

**Claude Haiku / GPT-4o-mini:**
- Structured prompt expected score: 1–3
- Typically ignores structural requirements entirely and generates the simplest working version

**Hardest requirements to follow (across all models):**
1. validate function (item 6): most commonly skipped
2. Explaining "which file to edit" (item 7): often only a vague description, no specific file name
3. Not using index for ids (item 3): models sometimes write `id: index`

**The "pseudo-separation" trap:**
Some models generate code that looks structured but isn't:
```typescript
// Looks separated, but id is actually the array index
const sections = [
  { id: 0, title: "Hero", content: "..." },
  { id: 1, title: "Problem", content: "..." },
]
```
This is the most common failure mode — watch for it when scoring.

---

## VII. How to Run the Tests

1. Open the model you want to test (Claude.ai, ChatGPT, etc.)
2. Start a new conversation
3. Paste the "Naive Prompt" and wait for the complete response
4. Check each rubric item one by one and record the score
5. Start a new conversation (same model)
6. Paste the "Structured Prompt" and wait for the complete response
7. Check each rubric item one by one and record the score
8. Fill in the results table

**Practical scoring notes:**
- Open the model's generated code
- Check each of the 7 rubric items in order
- When unsure whether an item is satisfied, score conservatively (record 0)
- Note key findings in the comments column (e.g. "has manifest but id uses integers")

---

## VIII. Conclusion Framework

After testing, you should be able to answer:

**Q1: Are these prompts worth using?**
If structured prompts score ≥5 on Claude Sonnet and naive prompts score ≤2, the answer is: worth it for capable models, limited effectiveness for weaker models.

**Q2: Which requirements are futile to include in prompts?**
If validate (item 6) scores low across all models, this requirement needs a different enforcement mechanism (such as code review or CI).

**Q3: Which requirement is most worth investing in?**
Compare average scores across the 7 items — the lowest-scoring item is the bottleneck most worth investigating.

---

*This document is a starting point, not an endpoint. Test results will change our understanding of these prompts.*
