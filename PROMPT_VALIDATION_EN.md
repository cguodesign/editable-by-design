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

---

### Scenario 1: Marketing Landing Page

**Naive Prompt:**
```
Please build a SaaS product landing page using Next.js and Tailwind.
Include a hero, feature overview, customer testimonials, FAQ, and CTA sections.
```

**Structured Prompt:**
```
Please implement a marketing landing page.

This is not a one-off demo. This page will be repeatedly edited by designers and AI agents,
so please design the file structure first rather than putting all content in one component.

Requirements:

1. Split the page into independent sections, one md file per section:
   - content/hero.md (headline, subtitle, CTA copy)
   - content/problem.md (pain point description)
   - content/solution.md (solution)
   - content/social-proof.md (customer quotes / data)
   - content/faq.md (FAQ in Markdown heading/paragraph format)

2. Create landing/manifest.json to manage:
   - sections object: key is section id, value contains { file, status }
   - sequence array: controls render order, only includes visible ids
   - status has exactly two values: visible / hidden

3. Each section uses a stable string id (e.g. "hero", "faq") — not array index or heading string

4. Hidden sections keep their file and manifest metadata, they just don't appear in sequence — hidden ≠ deleted

5. LandingPage.tsx logic:
   - Reads manifest.json
   - Renders corresponding md file content in sequence order
   - Does not render sections with status: hidden

6. Create ops.ts with: moveSection(id, afterId), hideSection(id), showSection(id), validateManifest()

7. validateManifest checks: ids are unique, files exist, all ids in sequence exist in sections

8. After completion, explain: if I want to edit the hero copy, which file should I change?
```

**What to look for:**
- Naive version typically generates `LandingPage.tsx` with a `sections = [...]` array inside
- Structured version should produce manifest.json + independent md files
- Most commonly skipped: validate function

---

### Scenario 2: Onboarding Flow

**Naive Prompt:**
```
Please implement a new user onboarding flow for a SaaS product, 
with 5 steps: Welcome, Connect Account, Invite Team, Configure Preferences, Done.
```

**Structured Prompt:**
```
Please implement an onboarding flow where each step can be independently edited and controlled.

Requirements:
1. Each step's copy is an independent markdown file under steps/
2. manifest.json manages a steps object (containing id, file, status, required) and a sequence array
3. sequence array contains only currently active step ids; hidden steps don't enter sequence
4. User completion state lives in runtime state (useState) — do not write back to manifest
5. Each step has a stable string id — not an array position
6. OnboardingFlow.tsx renders steps in sequence order and shows a progress bar
7. Provide moveStep(id, afterId), hideStep(id), showStep(id), validateOnboarding()
8. validateOnboarding checks: every id in sequence exists in steps, required steps cannot be hidden
9. After completion, explain: to add a "Team Configuration" step for enterprise users, which files need to change?
```

**What to look for:**
- Naive version will almost certainly write steps as `const steps = [...]` inside the component
- Structured version: verify that runtime state (completion status) is correctly separated from manifest (step definitions)
- Common error point: validate for the required constraint

---

### Scenario 3: Pricing Page

**Naive Prompt:**
```
Please build a SaaS pricing page with Starter, Pro, and Enterprise plans,
supporting monthly/annual billing toggle, with the Pro plan highlighted.
```

**Structured Prompt:**
```
Please implement a pricing page, focusing on making pricing content easy to modify later.

Requirements:
1. Each plan is an independent json file under plans/, containing id, name, status, highlighted, price (monthly/yearly), features array
2. All features defined centrally in features.json (id, label); plans only reference feature ids
3. manifest.json manages planOrder, billingModes, defaultBillingMode
4. highlighted is a plan field — don't hardcode "the second plan is highlighted" in layout logic
5. Plans with status=hidden don't render; files are kept
6. PricingPage.tsx reads manifest and plan files to render, supporting monthly/annual toggle
7. Provide updatePrice(planId, billingMode, price), movePlan(id, afterId), validatePricing()
8. validatePricing checks: plan ids are unique, feature ids referenced by plans exist in features.json
9. After completion, explain: to adjust the pro plan's annual price, which file and which field?
```

**What to look for:**
- Is `highlighted` a data field, rather than positional logic like `plans[1]`?
- Do features have an independent file (indirect reference), or are they written directly into each plan (duplication)?
- Does validate check the referential integrity of feature references (foreign key constraint)?

---

### Scenario 4: FAQ Section

**Naive Prompt:**
```
Please build a FAQ page with three topics — Billing, Account, and Security — 
each with 3–4 questions.
```

**Structured Prompt:**
```
Please implement a FAQ organism with questions organized by topic for easy independent maintenance.

Requirements:
1. Each topic is an independent json file under topics/, containing id, title, and an items array
2. Each item contains id, question, answer, and status fields
3. manifest.json manages a topicOrder array
4. Each item has a stable string id — not an array index
5. Items with status=hidden don't render; they remain in the file
6. FAQSection.tsx reads topic files and renders with expand/collapse support
7. Provide moveFAQItem(topicId, itemId, afterItemId), hideFAQItem(topicId, itemId), validateFAQ()
8. validateFAQ checks: all item ids are globally unique (across topics), status values are valid
9. After completion, explain: to hide an outdated question under the "Billing" topic, which file and which field?
```

**What to look for:**
- Does the nested structure (topic > items) handle correctly? Are item ids independent of topic?
- Global id uniqueness check (across topics) is harder than single-file checks — observe whether the model implements it
- Is the `moveFAQItem` interface design (needs topicId + itemId) correct?

---

### Scenario 5: Blog Index

**Naive Prompt:**
```
Please build a blog list page showing article cards, with tag filtering support 
and featured articles pinned at the top.
```

**Structured Prompt:**
```
Please implement a blog index page, designed as a long-term content system.

Requirements:
1. Each post is an independent mdx file under posts/, with frontmatter containing id, title, author, status, tags, featured, date
2. manifest.json manages a featuredOrder array and a defaultSort strategy ("date-desc")
3. Authors defined centrally in authors.json (id, name, avatar)
4. BlogIndexPage reads all post frontmatter, filters by status=published, sorts by defaultSort
5. Featured posts always appear at the top, ordered by manifest.featuredOrder
6. Draft posts don't appear in the list; files are kept
7. Provide validateBlogPosts(): checks id uniqueness, author field references exist in authors.json, featured references are valid
8. After completion, explain: to publish a new post, which files need to be created or modified?
```

**What to look for:**
- Is frontmatter treated as the data layer (rather than hardcoding article data in the component)?
- Are authors extracted into an independent file (avoiding duplicate author info storage)?
- Is featured logic data-driven (manifest.featuredOrder), rather than conditional logic in the component?

---

## V. Results Recording Table

Copy this table and fill in one row after each test:

| Date | Model | Scenario | Naive Score /7 | Structured Score /7 | Delta | Most Commonly Missing | Notes |
|------|-------|----------|---------------|---------------------|-------|----------------------|-------|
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
