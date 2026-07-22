# Editable Artifact Patterns

Five structural shapes behind the products people build with AI — and the data model that keeps each one editable after the first generation, by you and your agents.

This is the companion gallery to the essay *[Agreeing on Data Structures](./DATA_STRUCTURE_AS_PROTOCOL_EN.md)*. The essay tells one story — a slide deck that stayed editable because ordering was split from content. This gallery generalizes it: every artifact an AI builds and then keeps editing has a *shape*, and there are only a handful of them.

---

## Design Philosophy

Current AI tools over-optimize for the first generation. The magic is the first screen; the pain is the second edit, the third, the handoff. That pain is almost never the model being insufficiently clever — it's the tool emitting a structure that can't be continuously edited.

Whether an artifact survives editing comes down to its **data model**, and data models sort into five **structural archetypes**. Each is defined by *what carries the meaning* — and each breaks in a specific way when you encode identity as position.

| Archetype | The meaning is… | Manifest shape | Breaks when |
|-----------|-----------------|----------------|-------------|
| **Sequence** | linear order | ordered array of ids | `position` is identity → cascade drift |
| **Tree** | nesting / containment | node → parent, ordered children | the path string is identity → moving a branch breaks every descendant |
| **Graph** | references between units | nodes + edges by id | edges are index-based → inserting a node rewires the wrong ones |
| **Grid** | 2-D addressing | rowIds × colIds | a cell is `(rowIndex, colIndex)` → inserting a column misaligns data |
| **Registry** | a name used across files | `{ name: value }` | references use the value, not the name → global find-replace fragility |

Under all five sits the same protocol the essay describes. A structure has to answer four questions, and a good one answers them *structurally* rather than hoping the agent remembers:

- **Where to change** — content isolated into files, so the model reads only what it edits.
- **How to change** — an agreed operation vocabulary (`move`, `hide`, `connect`, `rename`…).
- **How to reference** — a stable string id, so references never drift across steps.
- **How to verify** — a `validate()` that enforces referential integrity, the filesystem's foreign keys.

And every structure serves three readers at once:

| Dimension | Who it serves | Goal | Database analogue |
|-----------|---------------|------|-------------------|
| **Human edits** | the person editing by hand | open the file and understand it | `user_seen_id` — a semantic string |
| **Algorithm edits** | the agent executing ops | O(N) lookup, O(1) op, no cascade | `primary_key` — stable, never changes |
| **Model reads** | the LLM parsing state | read only the file that changes | `file_path` — content isolation |

The examples below are **product classes**, not widgets — the kind of thing you'd build with an AI coding agent and then maintain for years. Four per shape; the first (★) is worked in most depth. Pick the shape that matches your artifact; the prompt and manifest are ready to copy.

---

## Quick Reference

| Archetype | The meaning is | Core manifest | Product classes |
|-----------|----------------|---------------|-----------------|
| **Sequence** | linear order | ordered ids | slide maker ★ · video editor · form builder · newsletter builder |
| **Tree** | nesting | nodes + parents + children | doc app ★ · website builder · wiki · file manager |
| **Graph** | references | nodes + edges by id | automation builder ★ · whiteboard · data pipeline · agent orchestrator |
| **Grid** | 2-D addressing | rowIds × colIds | project tracker ★ · spreadsheet · CRM · BI dashboard |
| **Registry** | a name used across files | `{ name: value }` | design tokens ★ · localization · feature flags · template library |

---

## 1. Slide Maker `sequence`

*Product class: slide maker · timeline editor · form builder. Archetype ① Sequence.*

### ① What this pattern is

You're using AI to build a **slide-making product** — a deck tool, not a single deck. The product's whole job is to let people and their agents create, reorder, hide, and re-version slides *forever*. Whether that product's output survives the tenth edit comes down to one decision: **the data model behind a deck.**

That model is a **Sequence** — independent slide units, plus a manifest that owns their order, kept out of the content. Get it right and every feature you add later (drag-to-reorder, presenter mode, version history, an AI "tighten my deck" command) is a thin layer on a sound base. Get it wrong — `position` doubles as identity — and no amount of UI polish rescues it (essay §VI).

Same product shape, other domains: a **video editor** (clips on a timeline), a **form builder** (ordered questions), a **newsletter builder** (stacked blocks). All Sequence products.

**Best for (product classes):**
- Slide / deck makers
- Timeline editors — video, audio, animation
- Ordered-step builders — forms, wizards, email blocks

*Sweet-spot note:* the essay's Scenario B — a deck of 20–100 units with an agent as a primary editor. Under ~10 slides one file is fine; the manifest earns its keep once the product's users edit at scale (§VII).

### ② What the product must keep serving

The operations your users — and their agents — fire at the product for the life of every deck:

- "Reorder these — move *social-proof* before *pricing*."
- "Hide the *Q3-numbers* slide for the client version — don't delete it."
- "Insert a *competitive analysis* slide after *problem*, then regenerate the agenda."
- "Fork this deck into a 5-minute *investor* variant."

Each must be cheap and non-cascading — whether a human is dragging or an agent is calling a tool.

### ③ The effect of our structure

Every operation becomes a manifest-only or single-file change. The right column is the shape the essay opens with — one big JSON array where `position` is identity:

| Product operation | Sequence model | Naive `[{position, content}]` |
|---|---|---|
| Reorder a slide | Reorder ids in `order.json` — no content file opens | Rewrite the array; every downstream `position` shifts |
| "Move 3 before 7, then delete 6" | Two independent id ops, each self-contained | After step 1, old #7 is now #6 — step 2 deletes the wrong slide |
| Hide a slide | Set `status: "hidden"` — the file stays | Delete it to hide; can't tell hidden from gone |
| Insert a slide | Add one `{id, file}` entry | Renumber everything after it; external refs break |
| Edit one slide's copy | Open that one `.md` (agent reads ~20 lines) | Load the whole deck into context to find it |

The drag-to-reorder UI, version history, and "AI, rearrange my deck" are all thin layers on this — *if* the model is right. If it isn't, no feature on top can fix it.

### ④ Our prompt

Prompt Claude Code to build the deck's editable core — not a one-off deck:

```
Build the data layer for a slide-making product, so a deck stays editable by users
and AI agents over its whole life.

Requirements:
1. A deck is a folder: each slide is an independent markdown file under
   content/slides/ (e.g. 01-title.md).
2. order.json owns the sequence: an array of { id, file, status } — id is a stable
   semantic string ("agenda"), never a position or the filename number.
3. status is visible | hidden; hidden slides keep their file and metadata, they just
   don't render — hiding is not deleting.
4. The renderer reads order.json and renders slides in sequence; it hardcodes no order
   or content, so a drag-reorder UI can be added later without touching the model.
5. Provide ops.ts: moveAfter(id, afterId), swap(idA, idB), hide(id), show(id),
   insert(id, file, afterId) — the vocabulary both the UI and an agent call.
6. Provide validate(): every id is unique; every file exists; every afterId an op
   references exists in the manifest.
7. When done, explain: to reorder, which file changes; to edit one slide, which file changes.
```

### ⑤ Our structure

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

### ⑥ Our manifest

`order.json` holds sequence and state only — never a slide's content:

```json
[
  { "id": "title",    "file": "content/slides/01-title.md",    "status": "visible" },
  { "id": "problem",  "file": "content/slides/02-problem.md",  "status": "visible" },
  { "id": "agenda",   "file": "content/slides/03-agenda.md",   "status": "visible" },
  { "id": "timeline", "file": "content/slides/04-timeline.md", "status": "hidden"  }
]
```

Filename numbers (`01-`, `04-`) are historical artifacts; `id` is assigned independently, so reordering never renames a file — and external references (comments, links, an agent's "the agenda slide") never drift.

### ⑦ How your agent evaluates it

Hand your agent three checks — don't take our word that the product's output is editable.

**1. Run `validate()`** — the filesystem's foreign keys: ids unique, every `file` exists, every `afterId` an op references resolves in the manifest.

**2. The three-question probe** — a correct model answers *manifest / one file / no*:
- To reorder, does any **slide-content** file change? (Correct answer: no — only `order.json`.)
- To edit one slide, which **one** file?
- After "move 3 before 7, then delete 6," does the second op still hit the slide you meant? (Correct answer: yes — ids don't drift.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) — generate the data layer once from the prompt above, once from a naive "build me a slide maker" prompt, and compare.

---

## 2. Video Editor `sequence`

*Product class: video editor · audio / podcast editor · animation timeline. Archetype ① Sequence.*

### ① What this pattern is

You're building a **video-editing product** — clips arranged on a timeline. Like a slide maker, the meaning is **order**: the sequence of clips *is* the cut. It's a **Sequence** — each clip is an independent asset reference plus its trim, and an edit-decision list owns the order, kept separate from the media. Get it right and "ripple-delete a clip," "reorder scenes," "mute a track" are timeline-only edits. Get it wrong — clips keyed by their timeline position — and trimming clip 3 shifts every downstream timecode.

**Best for (product classes):**
- Video editors
- Audio / podcast editors
- Animation timelines & DAWs

*Sweet-spot note:* timelines past a handful of clips, revised across many sessions; the media files are big, so isolating the cut from the assets is what keeps edits cheap.

### ② What the product must keep serving

- "Reorder these scenes."
- "Ripple-delete this clip — close the gap."
- "Mute the B-roll track for now, don't remove it."
- "Swap in the re-render of the intro clip."

### ③ The effect of our structure

| Product operation | EDL model | Naive (clip = timeline position) |
|---|---|---|
| Reorder scenes | Reorder ids in `edl.json` | Rewrite; every downstream timecode shifts |
| Ripple-delete a clip | Remove one id; the rest are independent | Recompute every following start time |
| Mute / hide a clip | `status: "muted"` — the asset stays | Delete to mute; lose the take |
| Replace a clip's media | Point the id at a new asset file | Re-locate by position; risk hitting the wrong clip |

### ④ Our prompt

```
Build the data layer for a video-editing product, so a timeline stays editable by users
and AI agents over its whole life.

Requirements:
1. Each clip is an independent file under clips/ (e.g. c01.json) holding { src, in, out }.
2. edl.json owns the cut: an array of { id, clip, track, status } — id is a stable string,
   never the clip's position or start time.
3. status is active | muted; muting keeps the clip and its asset.
4. The player reads edl.json and lays clips out in order per track; timecodes are computed,
   never stored on the clip.
5. Provide ops.ts: moveAfter(id, afterId), rippleDelete(id), mute(id), unmute(id),
   replaceMedia(id, src).
6. Provide validate(): ids unique; every clip file exists; every referenced track is defined.
7. When done, explain: to reorder scenes, which file changes; to retrim one clip, which file.
```

### ⑤ Our structure

```
project/
├── edl.json
├── clips/
│   ├── c01.json
│   ├── c02.json
│   └── c03.json
└── Timeline.tsx
```

### ⑥ Our manifest

`edl.json` holds the cut; media lives in the clip files:

```json
[
  { "id": "intro",   "clip": "clips/c01.json", "track": "v1", "status": "active" },
  { "id": "demo",    "clip": "clips/c02.json", "track": "v1", "status": "active" },
  { "id": "b-roll",  "clip": "clips/c03.json", "track": "v2", "status": "muted"  }
]
```

Reorder `intro` and `demo` and not one timecode is stored to update — the player recomputes them from order.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — ids unique, every clip file exists, every track is defined.

**2. The three-question probe** — *manifest / no / no*:
- To reorder scenes, does any **media** file change? (Correct answer: no — only `edl.json`.)
- Does ripple-deleting a clip make you recompute downstream start times by hand? (Correct answer: no.)
- After a reorder, do the other clips' ids still point at the right takes? (Correct answer: yes.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a video timeline editor" prompt.

---

## 3. Form Builder `sequence`

*Product class: form builder · survey tool · quiz maker. Archetype ① Sequence.*

### ① What this pattern is

You're building a **form product** — an ordered set of questions, sometimes branching. The order is the flow. It's a **Sequence** — each field is an independent unit, and a manifest owns question order and visibility. The twist that makes identity non-negotiable: **saved responses reference fields**. Get it right and "reorder questions," "insert a field," "hide a question unless a prior answer is X" are manifest edits, and old responses still line up. Get it wrong — fields addressed by index — and inserting question 2 misaligns every stored response and breaks every "answer to Q4" reference.

**Best for (product classes):**
- Form & survey builders
- Quiz makers
- Onboarding wizards & application flows

*Sweet-spot note:* forms that grow, branch, and collect responses over time; responses keyed by field id survive every reorder.

### ② What the product must keep serving

- "Reorder these questions."
- "Insert an *email* field before *plan*."
- "Only show *company size* when *role* is *manager*."
- "Make *phone* required."

### ③ The effect of our structure

| Product operation | Sequence model | Naive (field = index) |
|---|---|---|
| Reorder questions | Reorder ids in `form.json` | Every saved response's field index misaligns |
| Insert a field | Add one `{id, file}` entry | Renumber; break every "answer to Q4" reference |
| Conditional visibility | `visibleWhen` references a field **id** | Position math that rots on the next reorder |
| Rename a field's label | Change the label; id and responses untouched | If label is identity, responses orphan |

### ④ Our prompt

```
Build the data layer for a form / survey product, so a form stays editable by users and
AI agents — and old responses stay valid — over its whole life.

Requirements:
1. Each field is an independent file under fields/ (e.g. email.md) with its type and copy.
2. form.json owns order and rules: an array of { id, file, required, visibleWhen } — id is
   a stable string; visibleWhen references another field by id, never by position.
3. Saved responses are stored keyed by field id, never by question number.
4. The renderer reads form.json; it hardcodes no order or condition.
5. Provide ops.ts: reorder(orderedIds), insert(id, file, afterId), setRequired(id, bool),
   setCondition(id, whenFieldId, equals).
6. Provide validate(): ids unique; every visibleWhen field id exists; every file exists.
7. When done, explain: to insert a question, do stored responses remap; to rename a label,
   what stays stable.
```

### ⑤ Our structure

```
form/
├── form.json
├── fields/
│   ├── email.md
│   ├── role.md
│   └── company-size.md
└── Form.tsx
```

### ⑥ Our manifest

`form.json` owns order and conditions; responses key on the same ids:

```json
[
  { "id": "email", "file": "fields/email.md", "required": true },
  { "id": "role",  "file": "fields/role.md",  "required": true },
  { "id": "company-size", "file": "fields/company-size.md",
    "visibleWhen": { "field": "role", "equals": "manager" } }
]
```

`company-size` shows based on the answer to the field with id `role` — reorder the form and the condition still holds, because it names a field, not a slot.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — ids unique, every `visibleWhen.field` exists, every file exists.

**2. The three-question probe** — *no / id / no*:
- Insert a field mid-form — do stored responses remap? (Correct answer: no — keyed by id.)
- What does a condition reference — a position or an id? (Correct answer: an id.)
- Rename a field's label — do past responses break? (Correct answer: no.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a form builder" prompt.

---

## 4. Newsletter Builder `sequence`

*Product class: newsletter builder · transactional-email designer · drip-campaign editor. Archetype ① Sequence.*

### ① What this pattern is

You're building an **email product** — stacked content blocks (header, article, CTA, footer) in order. It's a **Sequence** — each block is an independent unit, and a manifest owns block order and on/off state. Get it right and "reorder blocks," "hide the promo for segment B," "swap the CTA" are manifest edits, and a template is reusable across sends. Get it wrong — all blocks inlined in one HTML blob — and moving the CTA means surgery on a large file, and every variant is a fork you hand-maintain.

**Best for (product classes):**
- Newsletter builders
- Transactional-email designers
- Drip-campaign & landing-section editors

*Sweet-spot note:* templates reused and re-versioned across sends and segments; block reuse is the payoff.

### ② What the product must keep serving

- "Move the *CTA* above the *articles*."
- "Hide the *promo* block for the returning-customer segment."
- "Swap the CTA copy and link."
- "Duplicate this template for the *webinar* variant."

### ③ The effect of our structure

| Product operation | Sequence model | Naive (one HTML blob) |
|---|---|---|
| Reorder blocks | Reorder ids in `email.json` | Cut-and-paste inside a large file, easy to break |
| Hide a block for a segment | `status: "hidden"` — the block stays | Delete the markup; lose it for other sends |
| Swap a CTA | Edit that one block file | Find-and-replace across the blob |
| Fork a variant | Copy the manifest, reuse the block files | Copy the whole HTML, now two to maintain |

### ④ Our prompt

```
Build the data layer for a newsletter / email product, so a template stays editable and
reusable by users and AI agents over many sends.

Requirements:
1. Each block is an independent file under blocks/ (e.g. header.md, cta.md).
2. email.json owns the layout: an array of { id, file, status } — id is a stable string.
3. status is visible | hidden; hiding a block for a variant keeps the file.
4. The renderer composes blocks in order into the final email; it inlines no block content.
5. Provide ops.ts: reorder(orderedIds), hide(id), show(id), swap(idA, idB).
6. Provide validate(): ids unique; every block file exists.
7. When done, explain: to reorder blocks, which file changes; to make a variant, what you copy.
```

### ⑤ Our structure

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

### ⑥ Our manifest

```json
[
  { "id": "header",  "file": "blocks/header.md",  "status": "visible" },
  { "id": "article", "file": "blocks/article.md", "status": "visible" },
  { "id": "cta",     "file": "blocks/cta.md",     "status": "visible" },
  { "id": "promo",   "file": "blocks/promo.md",   "status": "hidden"  }
]
```

A variant is a new `email.json` that reuses the same block files in a different order with `promo` shown — no content is copied.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — ids unique, every block file exists.

**2. The three-question probe** — *manifest / yes / no*:
- To reorder blocks, does any block-content file change? (Correct answer: no — only `email.json`.)
- Can two variants share the same block files? (Correct answer: yes.)
- Does hiding the promo for one send remove it from the others? (Correct answer: no.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me an email template builder" prompt.

---

## 5. Doc / Notes App `tree`

*Product class: doc app · wiki / knowledge base · page builder. Archetype ② Tree.*

### ① What this pattern is

You're building a **document product** — pages that nest inside pages, sections that hold sub-sections. The meaning lives in the *nesting*: a page owns its child pages; a heading owns the blocks beneath it. That's a **Tree** — every node has a stable id and one parent, and the path a user sees (`Guide › Setup › Install`) is *derived by walking parents*, never stored.

Get it right and "move this section under that page," "promote a sub-page," "collapse a branch" are each one pointer change. Get it wrong — the path string *is* the identity — and moving one branch rewrites every descendant's address and breaks every link pointing into it.

Same product shape, other domains: **page / site builders** (nested layout), **knowledge bases** (category → article), **file / asset managers** (folders), outline editors.

**Best for (product classes):**
- Doc & notes apps
- Wikis & knowledge bases
- Website / page builders
- File & asset managers

*Sweet-spot note:* any tree past a few dozen nodes that agents reshape over time. A handful of flat pages doesn't need a tree manifest (§VII).

### ② What the product must keep serving

- "Move the *Billing* section under *Account*."
- "Promote *Install* to a top-level page."
- "Collapse the *Legacy* branch — hide it, keep the children."
- "Reorder the children of *Getting Started*."

### ③ The effect of our structure

| Product operation | Tree model | Naive (path string = id) |
|---|---|---|
| Move a subtree | Change one node's `parent` + its slot in `children` | Rewrite the path of every descendant; every inbound link breaks |
| Promote / reparent | One pointer update | Cascade-rename down the whole branch |
| Reorder siblings | Reorder ids in the parent's `children[]` | Position drift among siblings |
| Rename a node | Change `title`; the id and its links are untouched | Rename = new path = broken references |
| Hide a branch | `status: "hidden"` on the branch root | Delete to hide; lose the subtree |

The breadcrumb, the sidebar tree, and "AI, reorganize these docs" all sit on this — a node's identity is its id, and its location is just a pointer.

### ④ Our prompt

```
Build the data layer for a nested-document product (pages within pages), editable by
users and AI agents over its whole life.

Requirements:
1. Each node is an independent markdown file under nodes/ (e.g. install.md).
2. tree.json owns the hierarchy: a nodes map of { file, children: string[], status } plus
   a root array of top-level ids. A node's parent is implied by whose children it is in.
3. id is a stable semantic string ("install"); the displayed path (Account › Billing) is
   derived by walking parents at render time, never stored.
4. status is visible | hidden; hiding a branch keeps its files and children.
5. The renderer reads tree.json and walks it; it hardcodes no path or nesting.
6. Provide ops.ts: moveNode(id, newParentId, afterId), reorder(parentId, orderedIds),
   promote(id), hide(id), show(id).
7. Provide validate(): every id in any children[] exists as a node; no node is its own
   ancestor (no cycles); every non-root node appears in exactly one children[].
8. When done, explain: to move a section, which file changes; to rename a page, what stays stable.
```

### ⑤ Our structure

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

### ⑥ Our manifest

`tree.json` holds structure only; the path is never written down:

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

`Account › Billing` is computed by walking parents, so moving `billing` under a different node can't break a stored path or a link — links point at the id `billing`.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every child id resolves to a node; no cycles (no node is its own ancestor); every non-root node has exactly one parent.

**2. The three-question probe** — *manifest / zero / no*:
- To move a section to a new parent, how many **node** files change? (Correct answer: zero — only `tree.json`.)
- To rename a page's title, does any link pointing at it break? (Correct answer: no — links use the id.)
- To hide a branch, do its children survive? (Correct answer: yes.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a doc app" prompt.

---

## 6. Website / Page Builder `tree`

*Product class: website builder · page / layout editor · visual app builder. Archetype ② Tree.*

### ① What this pattern is

You're building a **visual builder** — sections contain rows, rows contain columns, columns contain blocks. The meaning is **containment**: a node's parent is its layout container. It's a **Tree** — every element has a stable id and a parent, and its render path is derived. Get it right and "move this block into that column," "wrap these in a container," "reorder sections" are pointer edits. Get it wrong — elements addressed by a DOM index path (`section[1].row[0].col[2]`) — and dragging one block reindexes its siblings and detaches every style and interaction bound to the old path.

**Best for (product classes):**
- Website & page builders
- Email-layout editors
- Visual app / prototype builders

*Sweet-spot note:* layouts with real nesting that get rearranged; a single flat section doesn't need a tree.

### ② What the product must keep serving

- "Move this button into the hero column."
- "Wrap these three cards in a new container."
- "Reorder: put the pricing section above features."
- "Hide this section on mobile."

### ③ The effect of our structure

| Product operation | Tree model | Naive (DOM index path = id) |
|---|---|---|
| Move a block | Change its `parent` + slot | Reindex every sibling; styles bound to the old path break |
| Wrap a selection | Insert a container node, reparent the selection | Rebuild the index path for everything below |
| Reorder sections | Reorder ids in `root` | Position drift; responsive rules follow the wrong node |
| Hide responsively | `status` / `hiddenOn` by id | Delete-and-restore, losing nested content |

### ④ Our prompt

```
Build the data layer for a visual page builder, editable by users and AI agents over its
whole life.

Requirements:
1. Each element is a node under blocks/ (e.g. hero.json) holding its type and props.
2. tree.json owns layout: a nodes map of { file, children: string[], status } and a root
   array. A node's parent is whoever lists it in children.
3. id is a stable string; the render path is derived by walking parents, never stored.
4. status is visible | hidden (plus optional hiddenOn breakpoints); hiding keeps children.
5. The renderer walks tree.json; components read their own props file and hardcode no path.
6. Provide ops.ts: moveNode(id, newParentId, afterId), wrap(ids, containerType),
   reorder(parentId, orderedIds), hide(id).
7. Provide validate(): every child id exists; no cycles; every non-root node has one parent.
8. When done, explain: to move a block, which files change; to reorder sections, which one file.
```

### ⑤ Our structure

```
site/
├── tree.json
├── blocks/
│   ├── hero.json
│   ├── features.json
│   └── pricing.json
└── Renderer.tsx
```

### ⑥ Our manifest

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

Drag `hero-cta` into `features` and only its parent pointer changes — its props file and its own id stay put.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every child id exists, no cycles, one parent per non-root node.

**2. The three-question probe** — *pointer / zero / no*:
- To move a block to another container, what changes — a pointer or an index path? (Correct answer: a pointer.)
- How many **block** files change? (Correct answer: zero — only `tree.json`.)
- Does reordering sections detach a section's responsive rules? (Correct answer: no — rules key on id.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a drag-and-drop page builder" prompt.

---

## 7. Wiki / Knowledge Base `tree`

*Product class: wiki · knowledge base · help center. Archetype ② Tree.*

### ① What this pattern is

You're building a **knowledge product** — categories contain sub-categories contain articles. The meaning is **membership**: an article's breadcrumb and URL come from where it sits. It's a **Tree** — categories and articles are nodes with stable ids; the path is derived. Get it right and "move an article to another category," "merge two categories," "archive a section" are pointer edits. Get it wrong — the category stored as a string on each article — and renaming a category orphans every article that named it and breaks every URL.

**Best for (product classes):**
- Wikis & internal knowledge bases
- Help centers & support portals
- Documentation sites

*Sweet-spot note:* knowledge that grows to dozens–hundreds of articles and gets reorganized; archiving-not-deleting keeps history clean.

### ② What the product must keep serving

- "Move this article from *Billing* to *Account*."
- "Reorder the top-level categories."
- "Archive the outdated *v1 API* section — keep the articles."
- "Split *Guides* into *Beginner* and *Advanced*."

### ③ The effect of our structure

| Product operation | Tree model | Naive (category string on article) |
|---|---|---|
| Move an article | Change its slot in the category's `children` | Rewrite the article's category + its URL |
| Rename a category | Change `title`; the id and links are untouched | Every article naming the old string breaks |
| Merge / split categories | Repoint children | Re-tag every affected article by hand |
| Archive a section | `status: "archived"` on the node | Delete to hide; lose the articles |

### ④ Our prompt

```
Build the data layer for a knowledge-base product, editable by users and AI agents over
its whole life.

Requirements:
1. Each node is a file under nodes/: articles carry a body; categories are containers.
2. tree.json owns the hierarchy: a nodes map of { kind: "category"|"article", file?,
   children: string[], status } plus a root array. Parent is implied by children.
3. id is a stable slug; the breadcrumb and URL are derived from the path, never stored.
4. status is visible | archived; archiving keeps files and children.
5. Provide ops.ts: moveNode(id, newParentId, afterId), reorder(parentId, orderedIds),
   archive(id), restore(id).
6. Provide validate(): every child id exists; kind rules hold (articles have no children);
   no cycles.
7. When done, explain: to move an article, which file changes; to rename a category, what stays.
```

### ⑤ Our structure

```
kb/
├── tree.json
├── nodes/
│   ├── account.md
│   ├── billing.md
│   └── reset-password.md
└── KnowledgeBase.tsx
```

### ⑥ Our manifest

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

Rename *Account* and every article under it keeps its id and URL — the label changed, the identity didn't.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every child id exists; articles hold no children; no cycles.

**2. The three-question probe** — *pointer / no / yes*:
- To move an article, what changes — its category string or a pointer? (Correct answer: a pointer.)
- Does renaming a category break its articles' URLs? (Correct answer: no.)
- Does archiving a section keep its articles recoverable? (Correct answer: yes.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a help center" prompt.

---

## 8. File / Asset Manager `tree`

*Product class: file manager · digital-asset manager · media library. Archetype ② Tree.*

### ① What this pattern is

You're building a **file product** — folders within folders holding assets. The meaning is **containment**, and everything else (share links, references from other apps) points *into* the tree. It's a **Tree** — folders are nodes, assets are leaves, and the full path is derived. Get it right and "move a folder," "rename a folder," "share a subtree" are pointer edits. Get it wrong — the full path *is* the key — and moving a folder rewrites every child's key and breaks every share link and inbound reference.

**Best for (product classes):**
- File managers & cloud drives
- Digital-asset managers
- Media & photo libraries

*Sweet-spot note:* stores that get reorganized while links point into them; stable ids are what keep shares alive across a move.

### ② What the product must keep serving

- "Move the *2024* folder under *Archive*."
- "Rename *Drafts* to *Working* — keep every share link."
- "Tag these assets *approved*; hide the rejected ones."
- "Restore the folder I moved yesterday."

### ③ The effect of our structure

| Product operation | Tree model | Naive (full path = key) |
|---|---|---|
| Move a folder | Change its `parent` pointer | Rewrite every descendant's key; break every share link |
| Rename a folder | Change `name`; id and links untouched | New path = every inbound reference breaks |
| Tag / hide assets | `status` / `tags` by id | Position-based flags rot on reorganize |
| Restore a move | Repoint the parent back | Reconstruct paths from memory |

### ④ Our prompt

```
Build the data layer for a file / asset manager, editable by users and AI agents over its
whole life, where external share links must survive reorganizes.

Requirements:
1. Each node is an entry in tree.json: folders are containers, assets reference a stored
   blob via a stable id (never the path).
2. tree.json owns the hierarchy: a nodes map of { kind: "folder"|"asset", name, ref?,
   children: string[], status } plus a root array. Parent is implied by children.
3. The displayed path is derived by walking parents; share links point at a node id.
4. status is visible | hidden; tags are keyed by node id.
5. Provide ops.ts: moveNode(id, newParentId), rename(id, name), tag(id, tags), hide(id).
6. Provide validate(): every child id exists; no cycles; every asset ref resolves.
7. When done, explain: to move a folder, what breaks (nothing external); to rename, what stays.
```

### ⑤ Our structure

```
drive/
├── tree.json
├── blobs/
│   ├── a1b2.bin
│   └── c3d4.bin
└── FileManager.tsx
```

### ⑥ Our manifest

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

A share link points at the node id `logo`; move or rename its folder and the link still resolves — the id never moved.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every child id exists, no cycles, every asset `ref` resolves.

**2. The three-question probe** — *pointer / yes / no*:
- To move a folder, what changes — a pointer or every descendant's key? (Correct answer: a pointer.)
- Does a share link survive a folder rename? (Correct answer: yes.)
- Does moving a folder rewrite its children's stored ids? (Correct answer: no.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a file manager" prompt.

---

## 9. Automation Builder `graph`

*Product class: automation builder · agent orchestrator · data-pipeline tool. Archetype ③ Graph.*

### ① What this pattern is

You're building an **automation product** — users wire triggers to actions: *when a form is submitted → create a ticket → post a message.* The meaning lives in the **connections between steps**, not their order on a canvas. That's a **Graph**: nodes with stable ids, and edges that reference those ids.

Get it right and "insert a step in the middle," "rewire a branch," "delete a node" each touch only the edges involved. Get it wrong — steps connected by array index — and inserting one node silently rewires every connection after it. This is the archetype where `validate` earns its keep: an edge to a node that no longer exists is a dangling foreign key.

Same product shape, other domains: **agent / LLM-flow orchestrators**, **data pipelines** (models + dependencies), **state machines**, infra-as-code (resources referencing resources).

**Best for (product classes):**
- Automation / workflow builders
- Agent & LLM-flow orchestrators
- Data-pipeline / transform tools
- State machines

*Sweet-spot note:* graphs of ~10+ nodes edited over time. A two-step flow is fine hardcoded; the manifest pays off once branches and references multiply.

### ② What the product must keep serving

- "Insert an *approval* step between *submit* and *create-ticket*."
- "Route the *rejected* branch to *notify-owner* instead."
- "Delete the *legacy-webhook* node."
- "Disable this node without removing its connections."

### ③ The effect of our structure

| Product operation | Graph model | Naive (edges by node index) |
|---|---|---|
| Insert a node mid-flow | Add the node + two edges; every other edge is untouched | Every downstream index shifts; edges point at the wrong nodes |
| Rewire a branch | Change one edge's `to` | Recompute indices by hand |
| Delete a node | Remove the node + its edges; `validate` flags any dangling edge | Silent dangling connections, discovered at runtime |
| Disable a node | `status: "disabled"`; edges stay in place | Delete to disable; lose the wiring |

The canvas, the "test run," and "AI, add an approval step" all ride on this — because a connection names its endpoints by id, not by where they sit.

### ④ Our prompt

```
Build the data layer for an automation / workflow product, editable by users and AI
agents over its whole life.

Requirements:
1. Each node is an independent file under nodes/ (e.g. on-submit.json) holding its
   type and config.
2. graph.json owns the wiring: a nodes array of ids, and an edges array of
   { from, to, label } — from/to are node ids, never indices.
3. id is a stable semantic string ("create-ticket"); adding or removing nodes never
   renumbers anything.
4. status is enabled | disabled; disabling a node keeps its edges.
5. The runner reads graph.json and traverses edges; it hardcodes no order.
6. Provide ops.ts: addNode(id, file), connect(fromId, toId, label), disconnect(fromId, toId),
   rewire(fromId, newToId), disable(id), enable(id).
7. Provide validate(): every edge.from and edge.to is a defined node (no dangling edges);
   no orphan nodes; every node is reachable from a trigger.
8. When done, explain: to insert a step mid-flow, which edges change; to delete a node,
   what validate catches.
```

### ⑤ Our structure

```
flow/
├── graph.json
├── nodes/
│   ├── on-submit.json
│   ├── create-ticket.json
│   └── post-message.json
└── FlowCanvas.tsx
```

### ⑥ Our manifest

`graph.json` holds the wiring; edges reference node ids:

```json
{
  "nodes": ["on-submit", "create-ticket", "post-message"],
  "edges": [
    { "from": "on-submit",     "to": "create-ticket", "label": "always" },
    { "from": "create-ticket", "to": "post-message",  "label": "on success" }
  ]
}
```

To insert `approval` between `on-submit` and `create-ticket`, you add the node and re-point two edges — every other edge is exactly as it was. No index anywhere means nothing drifts.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — the clearest foreign-key check in the gallery: no edge points at a missing node (no dangling edges), no orphan nodes, every node reachable from a trigger.

**2. The three-question probe** — *two edges / no / yes*:
- To insert a node mid-flow, how many **other** edges change? (Correct answer: none — you add two.)
- Does inserting a node ever rewire an existing connection? (Correct answer: no.)
- After deleting a node, does `validate` catch the now-dangling edges? (Correct answer: yes.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a workflow builder" prompt.

---

## 10. Whiteboard / Diagram Tool `graph`

*Product class: whiteboard · diagramming tool · mind-map. Archetype ③ Graph.*

### ① What this pattern is

You're building a **diagramming product** — shapes connected by arrows. The meaning is the **connections**, not the pixels. It's a **Graph** — shapes are nodes with stable ids, connectors are edges referencing node ids. Get it right and "delete a shape," "reconnect an arrow," "insert a node on an edge" touch only the involved edges. Get it wrong — connectors bound to a shape's array index or x/y position — and deleting a shape leaves arrows pointing at nothing, or at whatever shape slid into that slot.

**Best for (product classes):**
- Whiteboards
- Flowchart & diagram tools
- Mind-maps & org-chart builders

*Sweet-spot note:* diagrams that get restructured, not just drawn once; connectors that must follow their shapes.

### ② What the product must keep serving

- "Reconnect this arrow to the *Approved* box instead."
- "Delete this shape and clean up its arrows."
- "Drop a node onto this arrow, splitting it in two."
- "Group these shapes into a container."

### ③ The effect of our structure

| Product operation | Graph model | Naive (connector by index / coords) |
|---|---|---|
| Reconnect an arrow | Change one edge's `to` | Recompute endpoints from position |
| Delete a shape | Remove node + its edges; `validate` flags strays | Arrows point at nothing or the wrong shape |
| Split an edge with a node | Replace one edge with two, add a node | Re-derive every index around it |
| Move a shape | Change x/y on the node; edges follow the id | Connectors snap to whatever's now nearby |

### ④ Our prompt

```
Build the data layer for a diagramming / whiteboard product, editable by users and AI
agents over its whole life.

Requirements:
1. Each shape is a node under nodes/ (e.g. n1.json) with its geometry and label.
2. graph.json owns the wiring: a nodes array of ids and an edges array of
   { id, from, to } — from/to are node ids, never positions.
3. Deleting a node removes its edges; validate must catch any edge left dangling.
4. Provide ops.ts: addNode(id, file), connect(fromId, toId), reconnect(edgeId, newToId),
   deleteNode(id), splitEdge(edgeId, newNodeId).
5. Provide validate(): every edge.from and edge.to is a defined node; no dangling edges.
6. When done, explain: to delete a shape, what happens to its arrows; to reconnect, which edge.
```

### ⑤ Our structure

```
board/
├── graph.json
├── nodes/
│   ├── n1.json
│   ├── n2.json
│   └── n3.json
└── Canvas.tsx
```

### ⑥ Our manifest

```json
{
  "nodes": ["start", "review", "approved"],
  "edges": [
    { "id": "e1", "from": "start",  "to": "review" },
    { "id": "e2", "from": "review", "to": "approved" }
  ]
}
```

Delete `review` and `validate` immediately reports `e1` and `e2` as dangling — you never ship arrows pointing at a hole.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — no edge points at a missing node.

**2. The three-question probe** — *edge / caught / no*:
- To reconnect an arrow, what changes — one edge or a coordinate? (Correct answer: one edge.)
- After deleting a shape, does `validate` catch its orphaned arrows? (Correct answer: yes.)
- Does moving a shape make its arrows snap to a neighbor? (Correct answer: no — edges hold ids.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a flowchart tool" prompt.

---

## 11. Data Pipeline Tool `graph`

*Product class: data-pipeline / ETL tool · build system · task scheduler. Archetype ③ Graph.*

### ① What this pattern is

You're building a **data-pipeline product** — transforms that depend on upstream transforms, a DAG. The meaning is **dependencies**. It's a **Graph** — each model is a node with a stable id, edges are its dependencies, and the runner topologically sorts by the edges. Get it right and "insert a staging model," "re-point a dependency," "disable a model" are edge edits. Get it wrong — execution order kept as a hand-maintained list — and inserting a model means resequencing everything downstream by hand, and a dependency cycle goes unnoticed until it deadlocks at runtime.

**Best for (product classes):**
- ETL / data-pipeline tools
- Build systems & task runners
- Dependency & job schedulers

*Sweet-spot note:* pipelines whose dependency graph changes as models are added; the cycle check is what saves a 2 a.m. incident.

### ② What the product must keep serving

- "Insert a *staging* model between *raw* and *report*."
- "Re-point *report* to read from *staging* instead of *raw*."
- "Disable *legacy-sync* without losing its dependencies."
- "Warn me if an edit introduces a cycle."

### ③ The effect of our structure

| Product operation | Graph model | Naive (hand-kept order list) |
|---|---|---|
| Insert a staging model | Add a node + two dependency edges | Manually resequence every downstream model |
| Re-point a dependency | Change one edge's source | Reorder the list and hope |
| Disable a model | `status: "disabled"`; deps stay | Delete it; downstream loses its inputs silently |
| Prevent a cycle | `validate` rejects it before run | Discover the deadlock at runtime |

### ④ Our prompt

```
Build the data layer for a data-pipeline product (a DAG of transforms), editable by users
and AI agents over its whole life.

Requirements:
1. Each model is a file under models/ (e.g. staging.sql) with its transform.
2. graph.json owns the DAG: a nodes array of model ids and an edges array of
   { from, to } meaning "to depends on from" — ids, never positions.
3. Execution order is derived by topological sort of the edges, never stored as a list.
4. status is enabled | disabled; disabling keeps the edges.
5. Provide ops.ts: addModel(id, file), addDep(fromId, toId), removeDep(fromId, toId),
   disable(id).
6. Provide validate(): every edge endpoint is a defined model; no cycle exists (a
   topological order must be computable); no orphan model.
7. When done, explain: to insert a staging model, which edges change; how a cycle is caught.
```

### ⑤ Our structure

```
pipeline/
├── graph.json
├── models/
│   ├── raw.sql
│   ├── staging.sql
│   └── report.sql
└── Runner.ts
```

### ⑥ Our manifest

```json
{
  "nodes": ["raw", "staging", "report"],
  "edges": [
    { "from": "raw",     "to": "staging" },
    { "from": "staging", "to": "report" }
  ]
}
```

The runner sorts `raw → staging → report` from the edges; add a model and you add edges, never renumber a run order.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every dependency points at a real model; no cycle; every model reachable.

**2. The three-question probe** — *edges / no / caught*:
- To insert a model mid-DAG, do you resequence a list? (Correct answer: no — you add edges.)
- Is run order stored or derived? (Correct answer: derived from edges.)
- If an edit creates a cycle, does `validate` catch it before running? (Correct answer: yes.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a data pipeline tool" prompt.

---

## 12. Agent / LLM-Flow Orchestrator `graph`

*Product class: agent orchestrator · LLM-flow builder · prompt-chain designer. Archetype ③ Graph.*

### ① What this pattern is

You're building an **agent-orchestration product** — steps (prompts, tools, routers) wired into a flow with conditional branches. The meaning is the **transitions between steps**, including "on failure" and "on condition." It's a **Graph** — each step a node with a stable id, edges are transitions carrying a condition. Get it right and "insert a guardrail," "add a retry branch," "swap a model node" are edge/node edits. Get it wrong — steps in an array run top-to-bottom — and adding a branch breaks the linear assumption and misroutes on the first non-happy path.

**Best for (product classes):**
- Agent orchestrators
- LLM-flow & prompt-chain builders
- RAG-pipeline designers

*Sweet-spot note:* flows with branching and retries, edited as the product learns; the reachability check catches dead steps.

### ② What the product must keep serving

- "Insert a *safety-check* step between *plan* and *act*."
- "On *tool-error*, branch to *retry* instead of failing."
- "Swap the *draft* step's model and config."
- "Disable the *summarize* step for now."

### ③ The effect of our structure

| Product operation | Graph model | Naive (linear step array) |
|---|---|---|
| Insert a guardrail | Add a node + two edges | Splice the array; every branch assumption shifts |
| Add a conditional branch | Add an edge with a `when` | No place for it in a linear list |
| Swap a step's config | Edit that node's file | Find it by index, risk the wrong step |
| Disable a step | `status: "disabled"`; edges stay | Remove it; the chain silently reconnects wrong |

### ④ Our prompt

```
Build the data layer for an agent / LLM-flow orchestrator, editable by users and AI
agents over its whole life.

Requirements:
1. Each step is a file under steps/ (e.g. plan.json) with its type (prompt|tool|router)
   and config.
2. graph.json owns the flow: a nodes array of step ids and an edges array of
   { from, to, when } — from/to are ids; when is a condition or "always".
3. status is enabled | disabled; disabling a step keeps its edges.
4. The runner starts at the entry node and follows edges whose condition matches.
5. Provide ops.ts: addStep(id, file), connect(fromId, toId, when), branch(fromId, toId, when),
   disable(id).
6. Provide validate(): every edge endpoint is a defined step; every branch condition is
   well-formed; every step reachable from entry; no unintended dead end.
7. When done, explain: to insert a guardrail, which edges change; how a dead step is found.
```

### ⑤ Our structure

```
agent/
├── graph.json
├── steps/
│   ├── plan.json
│   ├── act.json
│   └── retry.json
└── Orchestrator.ts
```

### ⑥ Our manifest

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

Insert `safety-check` between `plan` and `act` by adding a node and re-pointing one edge — the `tool-error → retry` branch is untouched.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every transition points at a real step; every step reachable from entry; no malformed condition.

**2. The three-question probe** — *edges / no / caught*:
- To insert a guardrail, how many existing branches change? (Correct answer: none — you re-point one edge.)
- Does adding a branch require re-indexing a step array? (Correct answer: no.)
- Does `validate` flag a step nothing routes to? (Correct answer: yes.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me an agent flow builder" prompt.

---

## 13. Project Tracker `grid`

*Product class: project / issue tracker · spreadsheet / database app · CRM. Archetype ④ Grid.*

### ① What this pattern is

You're building a **project-tracking product** — cards that live in columns (*Todo / Doing / Done*), or rows in a table with typed columns. The meaning is **two-dimensional**: a card is addressed by *(its id, the column it's in)*; a cell by *(rowId, colId)*. That's a **Grid**.

Get it right and "move a card to Done," "add a column," "reorder rows" each touch only ids. Get it wrong — a cell keyed by *(rowIndex, colIndex)* — and inserting a single column shifts every value one place and silently misaligns the data.

Same product shape, other domains: **spreadsheets / database apps**, **CRMs** (deals × stages), BI tables, scheduling grids.

**Best for (product classes):**
- Project / issue trackers & kanban boards
- Spreadsheet / database apps
- CRMs & pipelines
- BI / dashboard tables

*Sweet-spot note:* boards and tables that grow columns and rows and get reorganized. A fixed 3×3 table doesn't need this.

### ② What the product must keep serving

- "Move card *login-bug* to *Done*."
- "Add a *Blocked* column between *Doing* and *Done*."
- "Reorder: put *Doing* before *Todo*."
- "Archive the *Q1* column — keep its cards."

### ③ The effect of our structure

| Product operation | Grid model | Naive (cell = rowIndex, colIndex) |
|---|---|---|
| Move a card across columns | Change the card's `column` id + its slot | Recompute indices; risk landing in the wrong column |
| Add a column | Add one id to `columns[]` | Every cell's colIndex shifts; data misaligns |
| Reorder columns / rows | Reorder the id arrays | Values follow the wrong header |
| Archive a column | `status: "archived"`; cards keep their column id | Delete to hide; orphan the cards |

Drag-between-columns, saved filters, and "AI, add a Blocked column" all sit on this — a card names its column by id, so reshuffling axes never moves a card's data.

### ④ Our prompt

```
Build the data layer for a project-tracker product (cards in columns), editable by users
and AI agents over its whole life.

Requirements:
1. Each card is an independent markdown file under cards/ (e.g. login-bug.md).
2. board.json owns the axes: a columns array of { id, label, status }, and a cards map of
   { file, column, order } — column is a column id, order is the card's slot within it.
3. Both card ids and column ids are stable semantic strings; never address a card or cell
   by numeric row/column position.
4. status is visible | archived; archiving a column keeps its cards and their column id.
5. The board reads board.json; it hardcodes no column or card position.
6. Provide ops.ts: moveCard(id, toColumnId, afterId), addColumn(id, label),
   reorderColumns(orderedIds), archiveColumn(id).
7. Provide validate(): every card.column exists in columns; column ids unique; card ids unique.
8. When done, explain: to add a column, do any card values move; to move a card, which file changes.
```

### ⑤ Our structure

```
board/
├── board.json
├── cards/
│   ├── login-bug.md
│   └── dark-mode.md
└── Board.tsx
```

### ⑥ Our manifest

`board.json` holds both axes; a card points at its column by id:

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

Add a `blocked` column between `doing` and `done` and not one card moves — cards reference the column name, not its position.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every `card.column` is a real column id; column ids and card ids are each unique.

**2. The three-question probe** — *no / zero / yes*:
- To add a column between two others, do any card values move? (Correct answer: no.)
- To move a card across columns, how many **card** files change? (Correct answer: zero — only `board.json`.)
- After reordering columns, does every card still show under the intended header? (Correct answer: yes.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a kanban board" prompt.

---

## 14. Spreadsheet / Database App `grid`

*Product class: spreadsheet · database / table app · data grid. Archetype ④ Grid.*

### ① What this pattern is

You're building a **spreadsheet product** — rows and typed columns, where a cell is addressed by *(rowId, colId)* and formulas reference other cells. It's a **Grid**. Get it right and "insert a column," "sort rows," "change a column's type" leave every value and formula addressed correctly. Get it wrong — cells in a 2-D array by *(rowIndex, colIndex)* and formulas by cell letter — and inserting one column shifts every value right and every formula points at the wrong cell.

**Best for (product classes):**
- Spreadsheets
- Database / table apps
- Data grids & internal tools

*Sweet-spot note:* tables where columns and rows are inserted, reordered, and referenced by formulas; id-addressing is what keeps formulas correct.

### ② What the product must keep serving

- "Insert a *margin* column between *cost* and *price*."
- "Sort rows by *revenue* — keep their identities."
- "Change *date* from text to a date type."
- "Hide the *internal-notes* column."

### ③ The effect of our structure

| Product operation | Grid model | Naive (cell = rowIndex, colIndex) |
|---|---|---|
| Insert a column | Add a `{id, name, type}`; cells key on colId | Every colIndex shifts; values misalign |
| Sort / reorder rows | Reorder rowIds; cells stay with their rowId | Row data detaches from its identity |
| Change a column's type | Change `type` on that column | Re-parse by position, risk wrong column |
| Formula reference | References a colId (`price * margin`) | References `C2`, which rots on insert |

### ④ Our prompt

```
Build the data layer for a spreadsheet / database product, editable by users and AI
agents over its whole life, where formulas must survive column and row edits.

Requirements:
1. schema.json owns the columns: an array of { id, name, type }; id is a stable string.
2. Each row is a record under rows/ (e.g. r001.json) keyed by column id, never by letter
   or index.
3. Formulas reference column ids (and row ids), never cell letters or positions.
4. Provide ops.ts: addColumn(id, name, type), reorderColumns(orderedIds), sortRows(byColId),
   setType(colId, type), hideColumn(colId).
5. Provide validate(): every cell key is a defined column id; column ids and row ids unique;
   every formula reference resolves.
6. When done, explain: to insert a column, do values move; what a formula references.
```

### ⑤ Our structure

```
sheet/
├── schema.json
├── rows/
│   ├── r001.json
│   └── r002.json
└── Grid.tsx
```

### ⑥ Our manifest

```json
// schema.json — the columns
{
  "columns": [
    { "id": "cost",   "name": "Cost",   "type": "number" },
    { "id": "margin", "name": "Margin", "type": "number" },
    { "id": "price",  "name": "Price",  "type": "formula", "expr": "cost * (1 + margin)" }
  ]
}
```

```json
// rows/r001.json — a record keyed by column id
{ "id": "r001", "cost": 40, "margin": 0.5 }
```

Insert a column between `cost` and `margin` and every value stays put — cells are keyed by `cost` / `margin`, and the `price` formula references those names, not `C2`.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every cell key is a real column id; ids unique; formula references resolve.

**2. The three-question probe** — *no / colId / yes*:
- Insert a column — do existing values move? (Correct answer: no — keyed by colId.)
- What does a formula reference — a letter or a column id? (Correct answer: a column id.)
- Sort rows — does each row keep its own values? (Correct answer: yes — cells travel with the rowId.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a spreadsheet app" prompt.

---

## 15. CRM / Pipeline `grid`

*Product class: CRM · sales pipeline · applicant / ticket tracker. Archetype ④ Grid.*

### ① What this pattern is

You're building a **CRM product** — deals move across stages (columns) and each carries typed fields (amount, owner, close date). It's a **Grid** with a field registry: a deal is addressed by *(id, stage)*, and its data by *(dealId, fieldId)*. Get it right and "move a deal to Won," "add a stage," "add a custom field" touch ids. Get it wrong — stage as a column index and fields as column positions — and inserting a stage misroutes every deal, and adding a field shifts everyone's values.

**Best for (product classes):**
- CRMs & sales pipelines
- Applicant / recruiting trackers
- Support-ticket boards

*Sweet-spot note:* pipelines that gain stages and custom fields over time; id-addressing keeps every deal's data attached through reorganizes.

### ② What the product must keep serving

- "Move *acme-corp* to *Won*."
- "Insert a *Negotiation* stage before *Won*."
- "Add a custom field *renewal date*."
- "Archive the *Legacy* stage — keep its deals."

### ③ The effect of our structure

| Product operation | Grid model | Naive (stage index / field position) |
|---|---|---|
| Move a deal | Change the deal's `stage` id | Recompute stage indices |
| Insert a stage | Add one id to `stages[]` | Every stage index shifts; deals misroute |
| Add a custom field | Add one id to the field registry | Every field position shifts; values misalign |
| Archive a stage | `status: "archived"`; deals keep their stage id | Delete to hide; orphan the deals |

### ④ Our prompt

```
Build the data layer for a CRM / pipeline product, editable by users and AI agents over
its whole life.

Requirements:
1. stages.json owns the pipeline: an array of { id, label, status }.
2. fields.json is a registry of custom fields: { id, label, type }.
3. Each deal is a file under deals/ (e.g. acme.json) holding { stage, fields: { fieldId: value } };
   stage is a stage id, field keys are field ids — never positions.
4. status on a stage is active | archived; archiving keeps its deals and their stage id.
5. Provide ops.ts: moveDeal(id, toStageId), addStage(id, label), addField(id, label, type),
   archiveStage(id).
6. Provide validate(): every deal.stage exists in stages; every field key exists in fields;
   ids unique per registry.
7. When done, explain: to insert a stage, do deals misroute; to add a field, do values move.
```

### ⑤ Our structure

```
crm/
├── stages.json
├── fields.json
├── deals/
│   ├── acme.json
│   └── globex.json
└── Pipeline.tsx
```

### ⑥ Our manifest

```json
// stages.json
[
  { "id": "lead",  "label": "Lead",  "status": "active" },
  { "id": "won",   "label": "Won",   "status": "active" }
]
```

```json
// deals/acme.json — stage + fields, all by id
{ "id": "acme", "stage": "lead", "fields": { "amount": 12000, "owner": "sam" } }
```

Insert a `negotiation` stage and no deal misroutes; add a field to `fields.json` and no deal's existing values shift — everything is keyed by name.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every `deal.stage` and field key is defined; ids unique per registry.

**2. The three-question probe** — *no / no / yes*:
- Insert a stage — do existing deals misroute? (Correct answer: no.)
- Add a custom field — do other deals' values shift? (Correct answer: no.)
- Archive a stage — are its deals recoverable? (Correct answer: yes.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a CRM pipeline" prompt.

---

## 16. BI / Dashboard Builder `grid`

*Product class: BI dashboard builder · report designer · monitoring board. Archetype ④ Grid.*

### ① What this pattern is

You're building a **dashboard product** — tiles placed on a grid, each with a query and a chart. It's a **Grid** where a tile's **identity is its id** and its position (`x, y, w, h`) is just data you can change. Get it right and "move a tile," "resize it," "swap its chart type" leave the tile's query and its saved drill-downs attached. Get it wrong — a tile's identity is its slot in the layout array — and rearranging the dashboard detaches every tile's filter and breaks every link that deep-links to a tile.

**Best for (product classes):**
- BI dashboard builders
- Report & analytics designers
- Monitoring / ops boards

*Sweet-spot note:* dashboards rearranged and re-scoped over time, with tiles referenced from links and alerts; id-addressing keeps those references alive.

### ② What the product must keep serving

- "Move the *revenue* tile to the top-left."
- "Make the *funnel* tile twice as wide."
- "Swap the *signups* tile from a bar chart to a line."
- "Hide the *debug* tile for the exec view."

### ③ The effect of our structure

| Product operation | Grid model | Naive (tile identity = layout slot) |
|---|---|---|
| Move / resize a tile | Change `x, y, w, h` on the tile id | Rearranging reindexes tiles; filters detach |
| Add a tile | Add a `{id}` + a layout entry | Splice the array; downstream tiles shift |
| Swap a tile's chart | Edit that tile's file | Locate by position, risk the wrong tile |
| Hide for a role | `status` / `roles` by id | Delete-and-restore, losing the query |

### ④ Our prompt

```
Build the data layer for a BI dashboard product, editable by users and AI agents over its
whole life, where deep-links and alerts reference individual tiles.

Requirements:
1. Each tile is a file under tiles/ (e.g. revenue.json) holding its query and viz config.
2. layout.json maps tile id -> { x, y, w, h, status }; the tile's identity is its id, and
   its position is data, never its identity.
3. Deep-links and alerts reference a tile id, never a slot.
4. status is visible | hidden (optionally per role).
5. Provide ops.ts: moveTile(id, x, y), resize(id, w, h), addTile(id, file), hide(id).
6. Provide validate(): every layout entry has a tile file; tile ids unique; no two tiles
   overlap in the grid.
7. When done, explain: to rearrange the board, what stays attached to each tile.
```

### ⑤ Our structure

```
dashboard/
├── layout.json
├── tiles/
│   ├── revenue.json
│   ├── signups.json
│   └── funnel.json
└── Dashboard.tsx
```

### ⑥ Our manifest

```json
{
  "revenue": { "x": 0, "y": 0, "w": 6, "h": 4, "status": "visible" },
  "signups": { "x": 6, "y": 0, "w": 6, "h": 4, "status": "visible" },
  "funnel":  { "x": 0, "y": 4, "w": 12, "h": 4, "status": "hidden" }
}
```

Drag `revenue` anywhere and its query file, its saved drill-down, and any alert pointing at `revenue` all stay attached — only its coordinates changed.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every layout entry has a tile file; ids unique; no overlaps.

**2. The three-question probe** — *coordinates / yes / no*:
- To move a tile, what changes — its coordinates or its identity? (Correct answer: coordinates.)
- Does an alert pointing at a tile survive a rearrange? (Correct answer: yes.)
- Does rearranging the board detach a tile's saved filter? (Correct answer: no.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a dashboard builder" prompt.

---

## 17. Design-System Tokens `registry`

*Product class: design-system / token manager · localization platform · feature-flag platform. Archetype ⑤ Registry.*

### ① What this pattern is

You're building a **design-system product** — a registry of named values (colors, spacing, type) that the rest of the product references *by name*: `color-brand`, `space-4`. There's no order and no nesting; the meaning is that **the name is a contract used across many files**. That's a **Registry**.

Get it right and "rename a token," "deprecate a value," "add a theme" propagate by name, with a `validate` sweep to catch stragglers. Get it wrong — components hardcode the literal value (`#3B82F6`) instead of the name — and every change is a fragile global find-replace. (This is the essay's §X design-tokens example, made into a product.)

Same product shape, other domains: **localization / i18n catalogs** (keys referenced everywhere), **feature-flag platforms**, config registries, API route tables, prompt / template libraries.

**Best for (product classes):**
- Design-system & token managers
- Localization / i18n platforms
- Feature-flag platforms
- Prompt / template libraries

*Sweet-spot note:* any value referenced from more than one place. A one-off constant used once doesn't need a registry.

### ② What the product must keep serving

- "Rename `color-primary` to `color-brand` everywhere it's used."
- "Deprecate `space-3` — warn on use, don't break."
- "Add a `dark` theme that overrides six tokens."
- "Find every component still using a raw hex."

### ③ The effect of our structure

| Product operation | Registry model | Naive (hardcoded values) |
|---|---|---|
| Rename a token | Change the key; `validate` lists every stale reference | Global find-replace on a value string; miss one, ship a bug |
| Deprecate a value | Mark it `deprecated`; `validate` warns on use | No signal; silent drift |
| Add a theme | An override map keyed by the same names | Duplicate every value by hand |
| Audit usage | Every use is a name → greppable, countable | Raw values scattered, unfindable |

Theming, "AI, migrate us off raw hex," and a token-usage report all ride on this — because the value lives in one place and everyone else holds only its name.

### ④ Our prompt

```
Build the data layer for a design-token product, editable by users and AI agents over
its whole life.

Requirements:
1. tokens.json is the registry: a map of { name: { value, status } }. status is
   active | deprecated; a deprecated token carries an alias pointing at its replacement.
2. Everything else references a token by name only — never inline a raw value where a
   token exists.
3. Themes live in themes/<name>.json as override maps keyed by the same token names;
   a theme never introduces a new inline value.
4. Provide ops.ts: addToken(name, value), renameToken(oldName, newName) that also updates
   references, deprecate(name, aliasName).
5. Provide validate(): every referenced name resolves to a defined token; flag any
   undefined reference and any raw literal used where a token exists; deprecated tokens
   must have an alias.
6. When done, explain: to change a color everywhere, which one file; to rename a token,
   what validate reports.
```

### ⑤ Our structure

```
tokens/
├── tokens.json
├── themes/
│   └── dark.json
└── useToken.ts
```

### ⑥ Our manifest

`tokens.json` is the single source; references hold only the name:

```json
{
  "color-brand":   { "value": "#4F46E5", "status": "active" },
  "color-primary": { "value": "#4F46E5", "status": "deprecated", "alias": "color-brand" },
  "space-4":       { "value": "16px",    "status": "active" }
}
```

```json
// themes/dark.json — overrides by the same names, never a new inline value
{ "color-brand": "#818CF8" }
```

A component uses `color-brand` by name; change the value once in `tokens.json` and every use follows. No component ever holds `#4F46E5`.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every referenced name is defined; no component hardcodes a raw value where a token exists; every deprecated token has an alias.

**2. The three-question probe** — *one file / yes / zero*:
- To change a color everywhere, which **one** file? (Correct answer: `tokens.json`.)
- Does one `validate` run find every stale reference after a rename? (Correct answer: yes.)
- To change a value, how many **component** files change? (Correct answer: zero.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a design-tokens system" prompt.

---

## 18. Localization Platform `registry`

*Product class: localization / i18n platform · string catalog · content manager. Archetype ⑤ Registry.*

### ① What this pattern is

You're building a **localization product** — a registry of message keys, each with a translation per locale; the app references keys, never literal strings. It's a **Registry** — the key is the contract shared by the code and every translator. Get it right and "rename a key," "add a locale," "find untranslated keys" are registry ops. Get it wrong — the app hardcodes English strings — and translating means hunting literals across the codebase, and a copy tweak silently desyncs every translation.

**Best for (product classes):**
- Localization / i18n platforms
- String catalogs
- Content / copy management

*Sweet-spot note:* any product shipping in more than one language or with copy managed apart from code; keys keep translations attached.

### ② What the product must keep serving

- "Rename `cta.signup` to `cta.getStarted` everywhere."
- "Add a `ja` locale — fill from the `en` base."
- "Mark `legacy.banner` deprecated."
- "List every key missing a `de` translation."

### ③ The effect of our structure

| Product operation | Registry model | Naive (hardcoded strings) |
|---|---|---|
| Rename a key | Change the key; `validate` lists stale references | Grep for the English string across the code |
| Add a locale | A new file keyed by the same keys | No mapping; translators guess context |
| Edit the base copy | One entry; translations flagged stale | Silent desync; translations drift |
| Find gaps | `validate` reports missing keys per locale | No way to know what's untranslated |

### ④ Our prompt

```
Build the data layer for a localization / i18n product, editable by users and AI agents
over its whole life.

Requirements:
1. keys.json is the registry of message keys: { key: { status, description } }.
2. Each locale is a file under locales/ (e.g. en.json, ja.json) mapping key -> string.
3. The app references a key only ("cta.getStarted"); never a hardcoded literal where a
   key exists.
4. status is active | deprecated.
5. Provide ops.ts: addKey(key), renameKey(oldKey, newKey) that updates references,
   addLocale(code, fillFrom), deprecate(key).
6. Provide validate(): every referenced key is defined; report keys missing a translation
   per locale; flag hardcoded strings where a key exists.
7. When done, explain: to add a language, what you copy; to rename a key, what validate reports.
```

### ⑤ Our structure

```
i18n/
├── keys.json
├── locales/
│   ├── en.json
│   └── ja.json
└── useT.ts
```

### ⑥ Our manifest

```json
// keys.json — the registry
{
  "cta.getStarted": { "status": "active", "description": "Primary CTA on the hero" },
  "cta.signup":     { "status": "deprecated", "alias": "cta.getStarted" }
}
```

```json
// locales/en.json — keyed by the same keys, never by position
{ "cta.getStarted": "Get started" }
```

Every locale file is keyed by `cta.getStarted`; rename the key once and `validate` finds any locale or component still on the old name.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every referenced key is defined; missing translations reported per locale; no hardcoded string where a key exists.

**2. The three-question probe** — *key / new file / reported*:
- What does the app reference — a literal string or a key? (Correct answer: a key.)
- To add a language, do you touch component code? (Correct answer: no — add a locale file.)
- Are untranslated keys discoverable? (Correct answer: yes — `validate` reports them.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me an i18n system" prompt.

---

## 19. Feature-Flag Platform `registry`

*Product class: feature-flag platform · config / settings registry · experiment manager. Archetype ⑤ Registry.*

### ① What this pattern is

You're building a **feature-flag product** — a registry of named flags the app checks by name, with rules deciding each flag's value per environment or segment. It's a **Registry** — the flag name is a contract across the codebase. Get it right and "rename a flag," "archive a stale flag," "audit flag usage" are registry ops. Get it wrong — code checks a literal boolean or a magic string — and retiring a flag means grepping literals, and a renamed flag silently defaults everywhere it wasn't updated.

**Best for (product classes):**
- Feature-flag platforms
- Config / settings registries
- Experiment / A-B managers & entitlements

*Sweet-spot note:* flags referenced from many call sites and rolled out over time; naming is what makes cleanup safe.

### ② What the product must keep serving

- "Rename `new_checkout` to `checkout_v2`."
- "Archive `beta_banner` — it's at 100%, keep the history."
- "Add a `staging` override for `dark_mode`."
- "Find code still referencing a removed flag."

### ③ The effect of our structure

| Product operation | Registry model | Naive (literal checks) |
|---|---|---|
| Rename a flag | Change the key; `validate` lists stale references | Grep a magic string; miss one, mis-gate a feature |
| Archive a flag | Mark `archived`; `validate` warns on lingering use | Delete it; every check silently defaults |
| Add an env override | An override map keyed by flag name | Fork the config; drift between envs |
| Audit usage | Every check is a name → countable | Literals scattered, unauditable |

### ④ Our prompt

```
Build the data layer for a feature-flag product, editable by users and AI agents over its
whole life.

Requirements:
1. flags.json is the registry: { name: { type, default, status } }. status is
   active | archived.
2. The app checks a flag by name only; never a literal boolean or magic string where a
   flag exists.
3. Environment overrides live in envs/<env>.json as maps keyed by flag name.
4. Provide ops.ts: addFlag(name, default), renameFlag(oldName, newName) updating references,
   archive(name), setOverride(env, name, value).
5. Provide validate(): every referenced flag is defined; archived flags are unreferenced;
   flag it if code uses a literal where a flag exists.
6. When done, explain: to retire a flag, what validate checks; to override per env, which file.
```

### ⑤ Our structure

```
flags/
├── flags.json
├── envs/
│   └── staging.json
└── useFlag.ts
```

### ⑥ Our manifest

```json
// flags.json
{
  "checkout_v2": { "type": "bool", "default": false, "status": "active" },
  "new_checkout": { "type": "bool", "default": false, "status": "archived", "alias": "checkout_v2" }
}
```

```json
// envs/staging.json — overrides by flag name
{ "checkout_v2": true }
```

Every call site checks `checkout_v2` by name; archive the old `new_checkout` and `validate` flags any code still referencing it.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — every referenced flag is defined; archived flags unreferenced; no literal where a flag exists.

**2. The three-question probe** — *name / reported / one file*:
- What does the code check — a literal or a flag name? (Correct answer: a flag name.)
- After archiving a flag, are lingering references reported? (Correct answer: yes.)
- To override a flag in staging, which one file? (Correct answer: `envs/staging.json`.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a feature-flag system" prompt.

---

## 20. Prompt / Template Library `registry`

*Product class: prompt library · template gallery · snippet / scaffold manager. Archetype ⑤ Registry.*

### ① What this pattern is

You're building a **template product** — a registry of named, reusable text artifacts that users browse, filter by category, and insert by id. It's a **Registry** (with a light ordering for "featured") — the id is the contract, and a category is a foreign key. Get it right and "add a template," "rename one," "recategorize," "feature-order" are registry ops, and adding a template touches no existing file. Get it wrong — templates in a big array referenced by position — and reordering breaks every "insert template #3" reference.

**Best for (product classes):**
- Prompt / template libraries
- Snippet & scaffold managers
- Reusable content-block libraries

*Sweet-spot note:* libraries that grow to dozens of items and get curated; id + category keep every reference stable as the set changes.

### ② What the product must keep serving

- "Add a *FAQ page* template."
- "Rename *landing-v1* to *landing*."
- "Deprecate the old *pricing* template — keep the file."
- "Move *onboarding* into the *growth* category; feature it first."

### ③ The effect of our structure

| Product operation | Registry model | Naive (positional array) |
|---|---|---|
| Add a template | Create one file with frontmatter — no existing file changes | Splice the array; renumber references |
| Rename / deprecate | Change the id/status; `validate` finds stale references | Position shifts; "template #3" now wrong |
| Recategorize | Change the `category` foreign key | Re-tag by hand across the array |
| Feature-order | Reorder ids in `featuredOrder` | Position drift in the featured list |

### ④ Our prompt

```
Build the data layer for a template / prompt library, editable by users and AI agents
over its whole life.

Requirements:
1. Each template is a markdown file under templates/ with frontmatter { id, title,
   category, status, featured }; the body is the template content.
2. categories.json is a registry of categories { id, name, order }.
3. manifest.json holds featuredOrder (ids) and defaultSort.
4. Everything references a template by id and a category by its id (a foreign key); never
   by array position.
5. status is published | draft; draft templates are hidden but their files are kept.
6. Provide ops.ts: addTemplate(id, file), rename(oldId, newId), deprecate(id),
   recategorize(id, categoryId).
7. Provide validate(): template ids unique; every category id exists in categories.json;
   every featuredOrder id exists.
8. When done, explain: to add a template, what existing files change; to reorder featured,
   which one line.
```

### ⑤ Our structure

```
template-gallery/
├── manifest.json
├── categories.json
├── templates/
│   ├── landing-prompt.md
│   └── pricing-prompt.md
└── TemplateGallery.tsx
```

### ⑥ Our manifest

```
// templates/landing-prompt.md — self-describing frontmatter
---
id: landing-prompt
title: Landing Page Prompt
category: marketing
status: published
featured: true
---
Build the data layer for a marketing landing page... (template body)
```

```json
// manifest.json — curation state only, never content
{ "featuredOrder": ["landing-prompt", "pricing-prompt"], "defaultSort": "category" }
```

Add `faq-prompt.md` with its frontmatter and it appears under its category automatically — no existing file changes, because nothing indexes templates by position.

### ⑦ How your agent evaluates it

**1. Run `validate()`** — template ids unique; every `category` exists in `categories.json`; every `featuredOrder` id exists.

**2. The three-question probe** — *no / id / one line*:
- To add a template, do any existing files change? (Correct answer: no.)
- What does "featured" reference — a position or an id? (Correct answer: an id.)
- To reorder featured, which one line changes? (Correct answer: `featuredOrder`.)

**3. Score it on the 7-point rubric** ([Prompt Validation protocol](./PROMPT_VALIDATION_EN.md)) vs a naive "build me a template gallery" prompt.

---

## Universal Constraint Prompt

Prepend this to any generation to bias the model toward an editable structure, whatever the archetype:

```
Before writing code, decide the artifact's shape (sequence / tree / graph / grid /
registry) and design its data model first.

Non-negotiables:
- Isolate frequently-edited content into separate files; the renderer reads a manifest,
  it hardcodes nothing.
- Give every object a stable string id. Never encode identity as a position, an array
  index, or a path string.
- Keep order/state/wiring in the manifest; keep content in the unit files.
- Provide an operation vocabulary (move / hide / connect / rename …) as functions, not
  ad-hoc file edits.
- Provide validate() that checks referential integrity (ids unique, references resolve).
- When done, explain — for each likely future edit — which single file or manifest line changes.
```

---

## Refactoring an Existing Project Prompt

For an artifact that already exists and hurts to edit:

```
This artifact is edited repeatedly but each change is risky. Refactor it toward an
editable data model without changing its rendered output.

1. Identify its shape: sequence, tree, graph, grid, or registry.
2. Find where identity is encoded as position/index/path — that's the root problem.
3. Extract content into per-unit files; introduce a manifest holding order/state/wiring
   by stable string id.
4. Replace in-place edits with an operation vocabulary + a validate() for referential
   integrity.
5. Show a before/after for one representative edit: how many files it used to touch vs now.
```
