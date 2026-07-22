# Agreeing on Data Structures: A Slide Ordering Problem

> This is not a design theory article. This is an honest account of what we accidentally got right — and where we stumbled.

---

## I. How It Started

A friend complained that reordering slides made with vibecoding was a nightmare.

My first reaction: yeah, that's annoying. Then I realized our own presentation system had already solved this problem — we just never thought of it as a "solution."

Our slides are stored as individual `.md` files, with a single `order.json` managing the sequence. Reordering means editing only `order.json`, never touching the content files. How did this structure come about? Honestly, it wasn't designed. When writing the first version, we thought "one big file is too hard to manage" and split it apart on a whim.

But that offhand decision turned out to be critical — not because it's "more elegant," but because it inadvertently defined a **protocol**: every type of change has a clear home, and the agent knows where to change it, how to change it, and how to verify the change. This article tries to explain why agreeing on a data structure is the same as agreeing on a collaboration protocol with an AI agent.

---

## II. Why AI-Generated Slides Are Hard to Edit

Before our structure, most AI-generated slides were organized like this:

**Form 1: One big JSON array**

```json
[
  { "position": 1, "content": "Title slide" },
  { "position": 2, "content": "Agenda" },
  { "position": 3, "content": "Problem statement" }
]
```

**Form 2: One big HTML or Markdown file, all slides stacked inside**

Both forms look different but share three fundamental problems:

**Problem 1: No content isolation.** The entire presentation is one file. Asking an agent to "edit the title on slide 3" means it has to locate, modify, and not break surrounding content in a large file. The larger the context, the lower the precision, the higher the chance of collateral damage. This also directly wastes tokens — changing one slide requires loading the entire presentation into context.

**Problem 2: Position is identity.** `position: 3` simultaneously plays two roles: sort order and unique identifier. When you say "move slide 3 before slide 7," positions shift after the operation — the old slide 7 becomes slide 6. Your next instruction "delete slide 6" now points at the wrong object. This isn't a model problem; it's the data structure **coupling identity and position together**.

**Problem 3: No execution protocol.** The model doesn't know whether "slide 3" refers to position 3 before or after the last operation. Every turn is guessing at current state. After multiple operations, errors accumulate, and nobody knows which original slide is now in position 5.

These three problems share a common root: no protocol was agreed upon at generation time. AI generated something that works, but not something **that can be continuously edited**.

---

## III. What We Built

Our file structure looks like this:

```
content/presentation/slides/
├── order.json
├── 01-title.md
├── 02-context.md
├── 25-agenda.md
└── 24-timeline.md
```

The actual structure of `order.json`:

```json
[
  { "currentIndex": 1, "file": "01-title.md" },
  { "currentIndex": 2, "file": "02-context.md" },
  { "currentIndex": 3, "file": "25-agenda.md" },
  { "currentIndex": 4, "file": "24-timeline.md" }
]
```

Note that the numbers in file names (`25-agenda.md`, `24-timeline.md`) have nothing to do with `currentIndex`. File names are historical artifacts; `currentIndex` is assigned independently. Content and ordering are already decoupled.

Looking back, there's a better version: replace the integer `currentIndex` with a string ID:

```json
[
  { "id": "title",    "file": "01-title.md" },
  { "id": "context",  "file": "02-context.md" },
  { "id": "agenda",   "file": "25-agenda.md" },
  { "id": "timeline", "file": "24-timeline.md" }
]
```

String IDs have an advantage integers don't: no temptation to renumber. Integer `currentIndex` looks like a sequence — after an operation an agent sometimes "tidies it up" (1, 2, 3, 4...). Once renumbered, all external references break. String `"agenda"` has no such problem — it's just a name, with no impulse to sequentialize.

---

## IV. How the Data Structure Helps

Separating ordering from content is the result, not the cause. The real value is that this structural decision defined a **protocol** — every type of change has a clear home, and the agent knows where to look, how to change it, and how to verify the result. Without this protocol, the agent guesses every time. With it, every question has a clear answer.

**Where to change (content isolation)**

Each type of content lives in its own file. Editing slide copy? Open the corresponding `.md` file — don't touch `order.json`. Reordering? Only edit `order.json` — don't read the content files. This is the **true source of token savings**. Store 50 slides in one big file, and editing slide 3 requires loading the entire presentation into context. With separate files, editing slide 3 only requires reading `03-agenda.md`. Isolation logic shrinks the read/write scope precisely — not by "saving characters with shorter filenames," but by **preventing irrelevant content from entering the context**.

**How to change (operation vocabulary)**

Agreeing on valid operations — `swap`, `hide`, `show`, `moveAfter` — means the agent knows what it can do and how. Operations can be expressed as a command list, handed to humans for confirmation before execution, verified after each step:

```json
[
  { "op": "swap",      "idA": "agenda", "idB": "timeline" },
  { "op": "hide",      "id": "context" },
  { "op": "moveAfter", "id": "title",   "afterId": "agenda" }
]
```

**How to reference (stable references)**

After content isolation, cross-file and cross-step operations need a stable way to refer to objects. This is what string IDs provide: an agent can find the same object across multiple operations without references becoming invalid as order changes.

Without stable references, the agent faces stateful reasoning:

```
User:  Swap slide 3 and slide 7
Agent: Find "3" and "7" → execute swap → update internal state

User:  Now delete slide 6
Agent: Must first reconstruct "order after the last operation"
       → after multiple ops, errors accumulate
```

With stable IDs, each operation is an independent lookup:

```
User:  Swap agenda and timeline
Agent: findIndex("agenda") → posA;  findIndex("timeline") → posB
       swap;  done

User:  Delete context
Agent: findIndex("context") → pos;  splice;  done
```

```typescript
function swapById(
  order: { id: string; file: string }[],
  idA: string,
  idB: string
) {
  const posA = order.findIndex((s) => s.id === idA);
  const posB = order.findIndex((s) => s.id === idB);
  if (posA === -1 || posB === -1) throw new Error(`ID not found`);
  [order[posA], order[posB]] = [order[posB], order[posA]];
}
```

**How to verify (referential integrity)**

Once the protocol is defined, you need a mechanism to ensure it's being followed correctly. `validate` is the filesystem's foreign key constraint:

- Is every `id` unique?
- Does every `file` field point to a file that actually exists?
- Does every `afterId` in a `moveAfter` operation exist in the manifest?

Without validate, the protocol is just intent, not constraint.

---

### Three Dimensions to Satisfy Simultaneously

After establishing the overall protocol framework, the specific structural design still needs to serve three types of users. This maps to three database concepts:

| Dimension | Who uses it | Optimization goal | Analogous concept |
|-----------|-------------|-------------------|-------------------|
| **Human edits directly** | The person editing files by hand | Open the file and immediately understand it | `user_seen_id`: human-readable semantic string |
| **Algorithm edits** | Agent executing operations | O(N) lookup + O(1) op, no cascade updates | `primary_key`: stable, never changes |
| **Model reads** | LLM parsing current structure | Read only the file that needs changing | `file_path`: content isolation + short path |

Semantic string IDs (`"agenda"`) optimize both of the first two dimensions simultaneously — readable by humans, stable for algorithms. When `user_seen_id` directly equals `primary_key`, this is the optimal intersection. The user says "delete agenda," and the model doesn't need to do any resolution — the instruction directly hits the `primary_key`.

The `file_path` dimension's core is content isolation. Partitioning logic determines how much context the agent reads each time — this has far greater impact than the length of ID strings.

---

## V. Problems We Hit

Having covered what worked, here's what went wrong. Honesty about failures matters.

**Pit 1: Agents invent arbitrary filenames.** When we said "create a slide about competitive analysis," the agent would create a file — sometimes `competitive-analysis.md`, sometimes `comp-analysis.md`, sometimes `slide-12.md`. This meant `order.json` references and actual filenames could diverge. Fix: specify naming conventions explicitly in the prompt, or enforce them in `validate`.

**Pit 2: Hidden and deleted must be distinguished.** Our original scheme: removing from `order.json` = not displayed. But this made it impossible for the agent to tell whether a slide was "deleted" or "temporarily hidden." The correct approach adds a `status` field:

```json
{ "id": "context", "file": "02-context.md", "status": "hidden" }
```

The file remains; it just doesn't render. History is clean, and the agent knows the slide still exists.

**Pit 3: Multi-step operations need explicit ordering.** Agents sometimes process operations concurrently, or out of expected order. Command Pattern solves this, but you must explicitly tell the agent: "this operation list executes sequentially; complete each step before starting the next."

**Pit 4: Agents editing JSON line-by-line is extremely inefficient.** Sometimes an agent reads `order.json` line by line, locates a line, modifies it, then writes it back. This is not only slow but prone to formatting errors. Fix: provide helper functions so the agent calls a function instead of directly editing the file:

```typescript
moveAfter("agenda", "problem"); // move agenda to after problem
hide("context");                // hide context
show("timeline");               // show timeline
```

**Pit 5: Validate is required, not optional.** This is the most commonly skipped step, and the most important one. Without validate, any error can silently accumulate into a larger problem, undetected until render fails. It checks not just format, but referential integrity:

- Is every `id` unique in `order.json`?
- Does every referenced `file` actually exist?
- For any `moveAfter`, does the referenced `afterId` exist in the manifest?

These are the filesystem's "foreign key constraints."

---

## VI. Better Solutions Exist

Our choice of `order.json` + independent md files was reasonable given specific constraints, but it isn't the only good approach. Several alternatives are superior in specific scenarios — understanding why they're good is also a way of understanding our approach's limits.

**Drag-and-drop UI**

You could have Claude Code build a small web app on top of the existing `order.json` that encapsulates reordering as visual drag-and-drop. **Get the data structure right, and the UI layer can be added at any time without refactoring the foundation.** The reverse is also true: if the data structure is wrong (position is identity), no UI can fix the underlying chaos. This also demonstrates: agree on the data protocol first; UI is a replaceable presentation layer.

**Event Sourcing**

Rather than storing current state, store the history of all operations; current state = replay all events:

```json
[
  { "op": "add",  "id": "title",   "file": "01-title.md", "t": 1700000001 },
  { "op": "swap", "idA": "agenda", "idB": "timeline",     "t": 1700000043 },
  { "op": "hide", "id": "context",                        "t": 1700000055 }
]
```

Why it's good: naturally supports undo (trim the log), multi-person operations can be merged by timestamp, complete history is auditable. Appropriate for scenarios requiring full operation history.

**CRDT (Conflict-free Replicated Data Types)**

Mathematically guarantees that concurrent operations merge automatically, without locks or coordination. Why it's good: real-time collaborative editing doesn't require manual conflict resolution; eventual consistency has mathematical guarantees. Appropriate for products like Notion and Figma with real-time collaboration.

The cost of both alternatives: significantly higher implementation complexity, and current AI agents have limited understanding of these semantics. Over-engineering for our scenario.

---

## VII. The Over-Engineering Boundary

What approach makes sense depends on scale and usage patterns. Let's validate algorithmically first.

**Operation cost comparison across three structures:**

| Operation | One big file | Position IDs (integers) | Stable string IDs |
|-----------|-------------|------------------------|-------------------|
| Swap two items | O(file rewrite) | O(N), renumbering temptation | O(N) lookup, O(1) swap, **no renumbering** |
| Delete one item | O(file rewrite) | O(N) must update downstream refs | O(1) splice, external refs intact |
| Bulk reorder K items | O(file rewrite) | O(KN), cascade on each step | O(K), each step independent |
| Locate same object across steps | Must rebuild global state | Must rebuild global state | Direct key lookup |
| External refs (annotations, links) safe | ✗ | ✗ position drifts after ops | ✓ ID never changes |

The core advantage of stable string IDs isn't faster individual operations (Big-O is similar) — it's **eliminating downstream cascade updates**, making each operation's consequences affect only itself, not propagate outward.

Linked list analogy: a linked list node's pointer doesn't change when items are inserted or deleted, so mid-list insertion only modifies two pointers (O(1)), while an array requires shifting all subsequent elements (O(N)). Integer `currentIndex` resembles array semantics — renumbering temptation; string ID resembles linked list semantics — a name is just a name, no serialization impulse.

**Scale scenarios dictate the right choice:**

**Scenario A: 10 slides, single person, occasional AI edits**

One big file is perfectly adequate. Few operations, errors won't accumulate, the cost of establishing independent file structure exceeds the benefit. Over-structuring increases cognitive load — this is the classic form of over-engineering.

**Scenario B: 50 slides, AI as primary editor, needs git tracking (our scenario)**

Stable IDs + independent md files hit the sweet spot: file count is manageable in git, AI precision on single files significantly exceeds large files, multi-step operations can chain without accumulating state errors, `validate` provides filesystem-level foreign key integrity checking.

**Scenario C: 200 slides, multi-person team collaboration**

Independent file count becomes unwieldy, git conflict frequency rises. The reasonable choice is a database:

```sql
CREATE TABLE slides (
  primary_key   SERIAL PRIMARY KEY,
  user_seen_id  TEXT UNIQUE NOT NULL,   -- 'agenda', 'timeline'
  file_path     TEXT NOT NULL,           -- path to actual content file
  position      INTEGER NOT NULL,        -- current sort order, only field allowed to change
  status        TEXT DEFAULT 'visible'   -- visible / hidden / draft
);
```

Here `position` is the only field allowed to change; `user_seen_id` and `primary_key` never change. Database foreign key constraints automatically guarantee referential integrity — no need to write `validate` by hand.

**A practical heuristic: structural complexity should match edit operation complexity.**

| Edit pattern | Reasonable structure | Unreasonable choice |
|--------------|---------------------|---------------------|
| Write once, never edit | One big file | Database, independent files |
| Repeated reordering + AI-assisted edits | Stable IDs + independent files | One big file, CRDT |
| Multi-person collaboration + permissions | Database + API | Filesystem |
| Real-time concurrent editing | CRDT or Event Sourcing | Shared JSON file |

Under-engineering's cost is paid at usage time, growing with operation count. Over-engineering's cost is paid upfront at setup, a one-time high cognitive load. Both have costs — just different timing.

Our approach sits in row two, appropriate for scenarios where AI agents are the primary editor, file count is between 20 and 100, and git traceability is needed. Outside that range, choose a different approach.

---

## VIII. Through the Lens of Humorphism

[Humorphism](https://humorphism.com/) defines 10 foundations for human-AI collaboration (Notice, Align, Delegate, Execute, Decide, Communicate, Coach, Verify, Consent, Escalate) and specifies concrete interaction patterns for each. This framework, starting from the ideal interactions of human-AI collaboration, precisely describes how agents and humans "should" work together.

When we built the slide system, we weren't referencing any framework — we were just solving a concrete engineering problem. But looking back, we realized: **agreeing on a data protocol before starting work** is precisely the collaborative dynamic Humorphism describes. Not a coincidence; the same thing implemented at the engineering level.

The most accurate description of what we did: **we signed a contract with the agent before the first line of code was written.**

The contract's terms: in this structure, content changes go to the corresponding `.md` file, ordering changes go to the manifest, verification is done by calling `validate`. Operations have an agreed vocabulary: `swap`, `hide`, `show`, `moveAfter`. References use stable string IDs. These terms were established before work began; every subsequent interaction happens within this framework.

**This corresponds to Align (02).** Align says: before executing, humans and agents need to reach shared understanding on goals, constraints, and how to work together. Specifying the file structure in the prompt is alignment before execution — "if you're changing content, open the `.md` file; if you're changing order, edit the manifest; if you're verifying, call `validate`." Alignment doesn't require re-explaining every time — the structure itself carries the agreement.

**This corresponds to Consent (09).** Consent says: consequential actions require explicit human approval before execution. Our Command Pattern — the agent lists planned operations as a JSON array, a human confirms, then execution proceeds — is the engineering implementation of Consent. The contract defines what operations are legal (the vocabulary in `ops.ts`); each execution requires a human sign-off, approving a specific operation list, not a vague intent.

**This corresponds to Verify (08).** Verify says: confirm understanding is correct before acting. `validate()` runs after each operation, checking referential integrity — files actually exist, IDs are unique, foreign key references are valid. This isn't "hope the agent is smart enough not to make mistakes" — it's "verification" hardcoded into the structure itself. The contract is signed; reconciliation happens automatically after each execution.

Humorphism anticipated what good human-AI collaboration should look like: align first, obtain consent, verify continuously. Our data structure protocol, from the engineering practice direction, turns these three things from "interaction ideals" into "structural constraints" — not relying on the agent to remember the rules, but embedding the rules in the structure.

**Humorphism describes what should happen; the data structure protocol determines whether it can.**

---

## IX. Implications for Tools / Coding Agents / Harnesses

**Tool interfaces should expose stable IDs, not positions.**

```typescript
// Position semantics — state drifts after operations
swap_slides(from_position: 3, to_position: 7)

// ID semantics — references always valid
swap_slides(id_a: "agenda", id_b: "timeline")
```

Tool design itself can eliminate a class of user errors without relying on prompt constraints.

**Context compression must preserve identity anchors.** If a long conversation's compression mechanism turns "we're working on slide `agenda`" into "working on some slide," subsequent operations lose their reference. Compression should preserve all stable IDs that appeared in the conversation, not just content summaries.

**Add a pre-thinking round: imagine the user's next step.** Before generating any structured content, add a round of thinking: "After the user gets this, what are they most likely to want to change? What's the cost of making that change?"

Using slides as an example: the user's most likely operations are adjusting order, modifying a single slide's content, adding or removing slides. If you anticipate these three operation types at generation time, you'll naturally choose "independent files + stable IDs" rather than "one big JSON." The cost of this thinking round is minimal, but it elevates "generating something that works" to "generating something that can be continuously edited." This is the gap between a tool and a product.

**Prevent anti-patterns through data structure, not prompts.** Rather than writing "don't renumber currentIndex" in a prompt, use data structure to make renumbering structurally impossible — for instance, string IDs or UUIDs instead of sequential integers have no "tidy up" temptation.

**The larger product judgment.**

One insightful comment: "If AI design tools want to genuinely enter designer workflows, they can't just output beautiful screens. They need to output an **object system that can be continued to be edited**." This is precisely right. Each component needs a stable ID, ordering and content need to be separated, state needs to be trackable, operations need to be verifiable. This is the same problem as our `order.json`, just at larger scale with broader audience.

Current AI design tools — v0, Lovable, Framer AI, Figma AI, Uizard — over-optimize for first generation, underestimating the cost of second edit, third edit, handoff, and maintenance. The first generation is magic; the second edit onward is pain. This isn't the model being insufficiently clever — it's these tools outputting structures that don't support continuous editing.

Claude Code is the engineering-side landing point for this problem. AI design tools are its product-side main battlefield. Our slides system is a small-scale proof of survival: **agree on the data structure protocol first, and sustainable editing becomes possible.**

---

## X. What This Means for Designers

Designers encounter many UI interaction problems that are, at their root, data structure problems.

**Drag-and-drop sorting.** Most drag-and-drop sort components operate at the DOM position level. If the backend lacks stable IDs, frontend position changes can't reliably sync to the backend. When designing drag-and-drop sorting, first ask: "Does each object being sorted have an independent stable ID?"

**Comment anchoring.** In collaborative documents, two people adding comments simultaneously — if comments are anchored to paragraph position, any paragraph insertion causes all comments to shift. Google Docs solves this by assigning internal stable IDs to each paragraph and anchoring comments to the ID, not the position. Same problem at industry scale.

**Design tokens.** "Replace all uses of `--color-primary` with `--color-brand`" — this instruction executes reliably across files precisely because the token name is a stable protocol. If you use color values (`#3B82F6`) instead of token names, the operation becomes fragile.

**Conversation branches.** "Go back to proposal A, forget proposal B" — each proposal needs a stable ID so users don't have to re-describe it at length. This is a commonly overlooked detail in AI product design.

Common structure: **any scenario where humans and AI need to reference the same object across multiple steps requires agreeing on stable references upfront. Stable references are just one part of the protocol — the complete protocol also includes where to change, how to change, and how to verify.**

Based on this understanding, we've sorted the products people build with AI into five structural shapes — sequence, tree, graph, grid, registry — and worked each one through concrete product classes, with file structures, manifest designs, ready-to-use Claude Code prompts, and three-dimension optimization evaluation (human edits / algorithm edits / model reads): [Editable Artifact Patterns](./UI_PATTERNS_GALLERY_EN.md).

---

## Conclusion

We didn't design a clever system. We just split content from ordering on a whim one day, then discovered that decision solved many problems down the road.

In retrospect, the essence of this is: **agreeing on data structure first means agreeing on a collaboration protocol first.** The protocol answers four questions: where to change, how to change, how to reference, how to verify. With those four answers, the agent doesn't need to guess, humans don't need to repeat themselves, and errors don't silently accumulate.

For any human-AI collaborative task requiring multiple operations, spend five minutes before starting asking one question: "If this structure will be repeatedly edited, does each type of change have a clear home?" That doesn't guarantee everything goes smoothly, but it eliminates the starting point of a large number of potential failures.
