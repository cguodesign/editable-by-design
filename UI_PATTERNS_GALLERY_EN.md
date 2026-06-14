# UI Structure Design Gallery

> Each pattern includes: file structure, manifest example, and Claude Code prompts ready to copy and use.

## Design Philosophy

The core idea behind this Gallery is: **design for future edits, not just for the first generation.**

A one-off UI tends to cram everything into one large component, requiring you to understand the entire file every time a change is needed. An AI-agent-editable UI has different requirements — and those requirements must simultaneously serve three types of users:

### Three Dimensions of Optimization

| Dimension | Who uses it | Optimization goal | Field design implications |
|-----------|-------------|------------------|--------------------------|
| **Human edits** | People directly editing the manifest | Open the file and immediately understand it; know which line to change | `id` uses semantically readable strings: `"hero"`, `"pricing"` |
| **Algorithm edits** | Agents performing add/remove/update/reorder operations | O(N) lookup + O(1) operation, no cascading updates | `id` also serves as a stable primary_key, never changes with order |
| **Model reads** | LLMs parsing the manifest to understand structure | Express maximum semantics with minimum tokens | `file` uses short, self-explanatory paths: `content/hero.md` |

A semantic string `id` (like `"hero"`) simultaneously optimizes both the **human edit** and **algorithm edit** dimensions. When the id is the primary_key, what a human refers to is the same key the machine uses for lookup — the translation layer disappears. Short `file_path` values optimize **model reads**: `slide_uuid_4f3a.md` consumes more tokens but conveys less semantics; `hero.md` consumes fewer tokens and is self-explanatory.

### Four Structural Principles

- **Every object needs a stable string id** — do not use array index or position as a reference; inserting or deleting one element would invalidate all references
- **manifest.json manages order, status, and file references** — it is the "table of contents" for the entire structure; an agent can understand the page structure just by reading the manifest
- **validate checks referential integrity** — this is the filesystem equivalent of a foreign key constraint: every id and file path that appears in the manifest must actually exist
- **Copy goes in md/mdx, config goes in json, rendering logic goes in tsx** — the three are separated; each change only needs to touch one type of file

### Three Identifiers, Three Roles

Every well-structured AI-editable object needs three identifiers simultaneously, each optimized for a different user:

| Identifier | Who uses it | Optimization goal | Example |
|-----------|-------------|-------------------|---------|
| **`user_seen_id`** (semantic string id) | The person editing files by hand | Open the file and immediately understand it; know which object this is | `"hero"`, `"faq"`, `"pro-plan"` |
| **`primary_key`** (stable, never changes) | Agent executing operations | O(N) lookup + O(1) op, no cascade updates when order changes | Same as `user_seen_id` — when the string id is stable, these two collapse into one |
| **`file_path`** (content isolation) | LLM parsing current structure | Read only the file that needs changing, not the entire document | `content/hero.md`, `plans/pro.json` |

**Key insight**: Token savings from `file_path` come from **content isolation** — the model reads only the one file it needs to change. A short semantic path like `content/hero.md` also conveys meaning that `section_uuid_4f3a.md` does not. When a string `id` is stable (never renamed as order changes), `user_seen_id` and `primary_key` collapse into a single field — that's why `"hero"` simultaneously works for humans and machines.

---

## Quick Reference

| # | Pattern | Type | Best for |
|---|---------|------|---------|
| 1 | [Marketing Landing Page](#1-marketing-landing-page-content-section) | Content Section | SaaS homepages, feature launch pages, event registration pages |
| 2 | [Product Feature Page](#2-product-feature-page-content-section) | Content Section | Product feature detail pages, AI feature launch pages, differentiation comparison pages |
| 3 | [Campaign / Event Page](#3-campaign--event-page-content-section) | Content Section | Product launches, in-person events, annual summits |
| 4 | [Blog / Article Index](#4-blog--article-index-collection) | Collection | Tech blogs, product changelogs, content operations sites |
| 5 | [Case Studies Page](#5-case-studies-page-collection) | Collection | Customer case showcases, success stories, industry solution pages |
| 6 | [Help Center](#6-help-center-collection) | Collection | Product documentation, FAQ centers, support knowledge bases |
| 7 | [Pricing Page](#7-pricing-page-config-driven) | Config-Driven | SaaS pricing pages, plan comparison, enterprise pricing pages |
| 8 | [Dashboard Page](#8-dashboard-page-config-driven) | Config-Driven | Data dashboards, operations centers, user home pages |
| 9 | [Settings Center](#9-settings-center-config-driven) | Config-Driven | App settings pages, account management, preference configuration |
| 10 | [Onboarding Flow](#10-onboarding-flow-workflow) | Workflow | New user onboarding, product activation flows, setup wizards |
| 11 | [Form Builder](#11-form-builder-workflow) | Workflow | Multi-step forms, surveys, application flows |
| 12 | [Checkout / Purchase Flow](#12-checkout--purchase-flow-workflow) | Workflow | E-commerce checkout, SaaS upgrade payment, multi-step purchases |
| 13 | [AI Chat Prompt Presets](#13-ai-chat-prompt-presets-prompt-library) | Prompt Library | AI assistant configuration pages, system prompt management, role preset libraries |
| 14 | [Template Gallery](#14-template-gallery-prompt-library) | Prompt Library | Prompt template libraries, starter templates, design system starters |
| 15 | [Documentation Landing Page](#15-documentation-landing-page-content-section) | Content Section | Product documentation entry points, developer portals, API docs homepages |
| 16 | [Analytics Report Page](#16-analytics-report-page-config-driven) | Config-Driven | Data analysis reports, weekly ops reports, user behavior analysis |
| 17 | [Component Gallery / Design System Docs](#17-component-gallery--design-system-docs-collection) | Collection | Component library docs, design system showcases, UI Kit references |
| 18 | [Email Template Builder](#18-email-template-builder-workflow) | Workflow | Marketing emails, transactional emails, email template management |
| 19 | [User Profile Page](#19-user-profile-page-config-driven) | Config-Driven | User home pages, author pages, public profiles |
| 20 | [Admin List / Resource Management](#20-admin-list--resource-management-config-driven) | Config-Driven | Admin user lists, resource management tables, content moderation pages |
| 21 | [Workflow Builder](#21-workflow-builder-config-driven) | Config-Driven | Automation flow design, Trigger-Action configuration |
| 22 | [Changelog / Release Notes](#22-changelog--release-notes-collection) | Collection | Product update logs, version release notes |
| 23 | [Course / Lesson Page](#23-course--lesson-page-workflow) | Workflow | Online courses, tutorial sequences, step-by-step learning paths |
| 24 | [Comparison / Competitive Matrix](#24-comparison--competitive-matrix-config-driven) | Config-Driven | Competitor comparisons, feature matrices, solution selection pages |
| 25 | [FAQ Page / Section](#25-faq-page--section-config-driven) | Config-Driven | Standalone FAQ pages, FAQ sections embedded in pages |

---

## Content Sections

---

## 1. Marketing Landing Page `content-section`

**Best for:**
- SaaS product homepages
- New feature launch landing pages
- Event / promotion registration pages
- A/B test multi-variant landing pages

**Most likely future edits:**
- Reorder sections (move social-proof below hero)
- Replace hero copy and CTA button text
- Temporarily hide a section (e.g. hide the countdown after an event ends)
- Create variants for different audience segments (developer version / manager version)

**File structure:**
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

**Manifest example:**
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | `id` uses semantic names like `"hero"`/`"faq"` — open the manifest and immediately understand what each line is | ✅ |
| Algorithm edits | `id` is the primary_key; the `sequence` array only stores ids; swap/hide/show are all O(N) lookup + O(1) operations, no cascading | ✅ |
| Model reads | `file` path is `content/hero.md` (short, self-explanatory); reading the full manifest consumes the fewest LLM tokens | ✅ |

**Claude Code Prompt:**
```
Implement a marketing landing page.

This is not a one-off demo. This page will be repeatedly edited by designers and AI agents. Please design the file structure first, rather than writing all the content into a single component.

Requirements:

1. Break the page into independent sections, with one md file per section:
   - content/hero.md (includes headline, subheadline, CTA copy)
   - content/problem.md (pain point description)
   - content/solution.md (solution)
   - content/social-proof.md (customer testimonials / data)
   - content/faq.md (frequently asked questions, using Markdown headings and paragraph format)

2. Create landing/manifest.json to manage:
   - sections object: key is section id, value contains { file, status }
   - sequence array: controls render order, only includes ids with status "visible"
   - status has only two values: visible / hidden

3. Each section uses a stable string id (e.g. "hero", "faq") — do not use array index or title strings as references

4. Hidden sections retain their files and manifest metadata; they simply don't appear in the sequence — hiding is not the same as deleting

5. LandingPage.tsx logic:
   - Read manifest.json
   - Render md file content in sequence order
   - Do not hardcode any section order or copy inside the component

6. Create ops.ts with the following functions:
   - moveSection(id: string, afterId: string | null): void
     Move id to after afterId (afterId null means move to first position)
   - hideSection(id: string): void
     Remove id from sequence, set status to hidden, keep file and sections config
   - showSection(id: string): void
     Set status to visible, append to end of sequence
   - validateManifest(): ValidationResult
     Check: (a) all ids in sections are unique; (b) all file paths in sections point to existing files;
     (c) every id in sequence exists in the sections object; (d) return an error list, empty array means passed

7. When done, explain: if I want to edit the hero copy, which file should I change; if I want to move faq to after hero, which function should I call or which field in the manifest should I edit manually
```

---

## 2. Product Feature Page `content-section`

**Best for:**
- Product feature detail pages (one block per feature)
- AI new feature launch pages
- Competitor differentiation comparison pages
- Showing different feature sets by user persona

**Most likely future edits:**
- Add a new feature block (without affecting other blocks)
- Reorder feature display order
- Replace feature screenshots or demo GIFs
- Hide/show specific blocks by persona (developer / product manager / operations)

**File structure:**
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

**Manifest example:**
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

Frontmatter in each mdx file:
```mdx
---
id: ai-editor
title: AI Editor
status: visible
image: ../assets/ai-editor.png
persona: all
layout: image-right
---

Edit your content directly with AI, no need to switch tools. Supports natural language instructions and automatically updates the corresponding files.
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | IDs like `"ai-editor"`, `"collaboration"` are semantic; frontmatter fields like `persona` and `layout` are immediately readable when opening any mdx file | ✅ |
| Algorithm edits | `featureOrder` stores only IDs; adding/hiding/reordering feature blocks doesn't affect other blocks' files; O(1) lookup via `features` object | ✅ |
| Model reads | Editing a single feature's description only requires reading one `.mdx` file; changing display order only requires reading the manifest — two operations don't depend on each other | ✅ |

**Claude Code Prompt:**
```
Implement a product feature page that displays a list of the product's core features.

This page will be continuously updated by PMs and AI agents — adding new features, reordering, filtering by user persona — please design a file structure suited for long-term editing.

Requirements:

1. One independent mdx file per feature, placed in the features/ directory, with frontmatter containing:
   - id: string (stable unique id, e.g. "ai-editor")
   - title: string
   - status: "visible" | "hidden"
   - image: string (relative path pointing to assets/)
   - persona: "all" | "developer" | "pm" | "ops" (for filtering by role)
   - layout: "image-right" | "image-left" | "fullwidth"

2. The mdx body is the detailed description of the feature, supporting Markdown format

3. Create manifest.json:
   - featureOrder: string[] (controls render order)
   - defaultPersona: string
   - features object: key is id, value contains file and status

4. FeaturePage.tsx:
   - Accepts an optional persona prop for filtering
   - Reads manifest, renders in featureOrder order
   - Skips features with status "hidden"
   - Filters by persona ("all" features are visible to all personas)
   - Selects different display templates based on layout

5. Create ops.ts:
   - addFeature(feature: FeatureMeta, mdxContent: string): void
     Creates the mdx file, appends to the end of manifest featureOrder
   - moveFeature(id: string, afterId: string | null): void
   - hideFeature(id: string): void
   - showFeature(id: string): void
   - setPersona(id: string, persona: string): void
     Modifies the persona field of a specific feature
   - validateManifest(): ValidationResult
     Check id uniqueness, file existence, all ids in featureOrder have a corresponding feature config,
     and image files referenced in assets exist

6. When done, explain:
   - What files to create and what configs to change when adding a new feature
   - Which field to change if I want to show a feature only to "developer" users
```

---

## 3. Campaign / Event Page `content-section`

**Best for:**
- Product launch event pages
- In-person meetups / conferences
- Annual summits or hackathons
- Time-limited promotional pages

**Most likely future edits:**
- Update hero countdown and date copy
- Reorder agenda items
- Add or replace speaker information
- Switch CTA after the event ends (from "Register Now" to "Watch Replay")

**File structure:**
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

**Manifest example:**
```json
{
  "eventMeta": {
    "name": "Product Summit 2026",
    "date": "2026-09-15",
    "location": "Shanghai · World Expo Center",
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Speaker IDs like `"jane-doe"` and agenda IDs like `"keynote"` are semantic; each speaker/agenda item has its own file — open the file to edit directly | ✅ |
| Algorithm edits | `speakerOrder` and `agendaOrder` control ordering independently without interfering; `agenda[].speaker` is a foreign key reference that validate can check | ✅ |
| Model reads | Adding a speaker only requires creating `speakers/new-speaker.json` + updating `speakerOrder`; no need to read all other speaker files | ✅ |


**Claude Code Prompt:**
```
Implement a campaign / event page to display details of an in-person tech event.

This page will be frequently updated during event preparation (adding speakers, updating the agenda, changing CTAs). Please design a file structure that allows each part to be edited independently.

Requirements:

1. Page structure: hero, speakers grid, agenda timeline, closing CTA — order controlled by manifest

2. Copy-heavy content (hero, closing-cta) goes in md files:
   - content/hero.md: includes event name, date, location, main headline, subheadline
   - content/closing-cta.md: includes CTA copy and button text

3. Each speaker has an independent json file in the speakers/ directory:
   {
     "id": "jane-doe",
     "name": "Jane Doe",
     "title": "CTO @ Acme Corp",
     "bio": "...",
     "avatar": "assets/speakers/jane-doe.jpg",
     "status": "confirmed"
   }

4. Each agenda item has an independent json file in the agenda/ directory:
   {
     "id": "keynote",
     "title": "Opening Keynote",
     "time": "10:00-10:45",
     "speaker": "jane-doe",
     "room": "Main Hall",
     "description": "...",
     "status": "confirmed"
   }

5. manifest.json manages:
   - eventMeta (basic event info and status)
   - sections object (config and status for each section)
   - sequence array (section render order)
   - agendaOrder array (agenda display order)
   - speakerOrder array (speaker display order)

6. EventPage.tsx:
   - Reads manifest, renders each section by sequence
   - Speaker grid reads corresponding json by speakerOrder
   - Agenda timeline reads corresponding json by agendaOrder
   - Does not render hidden sections

7. Create ops.ts:
   - addSpeaker(speaker: SpeakerData): void
   - moveSpeaker(id: string, afterId: string | null): void
   - addAgendaItem(item: AgendaData): void
   - moveAgendaItem(id: string, afterId: string | null): void
   - hideSection(id: string): void / showSection(id: string): void
   - updateEventStatus(status: "upcoming" | "live" | "ended"): void
   - validateManifest(): ValidationResult
     Check: speaker ids unique, speaker field in agenda items references existing speaker ids,
     all file paths exist, all ids in sequence exist in sections

8. When done, explain:
   - What steps to take to add a new speaker
   - If the event has ended and I want to change the CTA to "Watch Replay", which file should I edit
```

---

## Collection

---

## 4. Blog / Article Index `collection`

**Best for:**
- Tech blog / product blog homepage
- Product changelog
- Content operations site article lists
- Newsletter archive pages

**Most likely future edits:**
- Pin a specific article (featured)
- Edit article categories or tags
- Reorder recommended articles on the homepage
- Toggle article published status (draft / published)

**File structure:**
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

**Manifest example:**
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

Frontmatter in each article:
```mdx
---
id: ai-editing-101
title: "AI Editing 101: Let an Agent Edit Your UI"
publishedAt: 2026-05-01
author: Jane Doe
category: engineering
tags: [ai, editing, agent]
status: published
excerpt: Learn how to design UI file structures that are easy for AI agents to edit continuously.
coverImage: ../assets/ai-editing-101-cover.jpg
---
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | IDs use slug format (`"ai-editing-101"`); frontmatter fields are directly readable and writable; `featuredOrder` array intuitively shows which posts are featured | ✅ |
| Algorithm edits | `featuredOrder` stores only IDs; adjusting featured order only changes this one array; `posts` object is O(1) lookup; status changes don't affect other post files | ✅ |
| Model reads | Editing post content only requires reading that one `.mdx` file; adjusting featured order only requires reading the manifest | ✅ |


**Claude Code Prompt:**
```
Implement a blog / article index page that lists all articles, with support for featured pinning, category filtering, and draft status management.

This blog will be continuously updated with articles frequently added, removed, reordered, and toggled in status. Please design a file structure suited for long-term maintenance.

Requirements:

1. One independent mdx file per article, placed in the posts/ directory, with frontmatter containing:
   - id: string (stable unique id, recommend slug format like "ai-editing-101")
   - title: string
   - publishedAt: string (ISO format date)
   - author: string
   - category: string
   - tags: string[]
   - status: "published" | "draft" | "archived"
   - excerpt: string (used for list page summary)
   - coverImage: string (optional, relative path)

2. Create manifest.json:
   - featuredOrder: string[] (list of ids for homepage featured articles, controls display order)
   - defaultSort: "publishedAt-desc" | "publishedAt-asc" (default sort for non-featured articles)
   - categories: string[] (list of all valid category ids)
   - posts object: key is id, value contains file and status (kept in sync with frontmatter)

3. BlogIndex.tsx:
   - Reads all published articles from manifest
   - Shows articles in featuredOrder first (in order)
   - Remaining articles sorted by defaultSort
   - Supports category prop for filtering
   - Draft and archived articles do not appear in the list

4. Create ops.ts:
   - addPost(meta: PostMeta, content: string): void
     Creates mdx file, updates manifest posts object
   - publishPost(id: string): void
     Set status to published (sync manifest and frontmatter)
   - archivePost(id: string): void
   - featurePost(id: string, position?: number): void
     Add to featuredOrder, position is insertion index (default end)
   - unfeaturePost(id: string): void
     Remove from featuredOrder
   - reorderFeatured(orderedIds: string[]): void
     Replace featuredOrder wholesale
   - validateManifest(): ValidationResult
     Check: post ids unique, file paths in manifest exist,
     all ids in featuredOrder are in posts,
     articles in featuredOrder have status "published"

5. When done, explain:
   - What files to create and what configs to change when adding a new article
   - If I want to pin an article as featured, which function to call or which field to change
```

---

## 5. Case Studies Page `collection`

**Best for:**
- Customer success case showcase pages
- Industry solution pages (organized by industry)
- Partner story pages
- ROI / data-driven success stories

**Most likely future edits:**
- Add a new customer case
- Reorder featured cases on the homepage
- Update KPI data for a specific case
- Filter display by industry or product line

**File structure:**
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

**Manifest example:**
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

Frontmatter in each case:
```mdx
---
id: acme-corp
company: Acme Corp
industry: fintech
logo: ../assets/acme-corp-logo.svg
heroImage: ../assets/acme-corp-hero.jpg
quote: "This product tripled our efficiency."
quotePerson: Jane Doe, CTO
status: visible
kpis:
  - metric: Efficiency gain
    value: "300%"
  - metric: Headcount saved
    value: "40 person-months"
  - metric: ROI
    value: "18 months"
products: ["ai-editor", "collaboration"]
---
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | IDs use company slugs (`"acme-corp"`); frontmatter fields like `kpis` and `quote` are semantically clear; `featuredOrder` is immediately understandable | ✅ |
| Algorithm edits | `featuredOrder` and `cases` object are separated; hiding a case only changes `status` — doesn't affect other case files; O(1) lookup | ✅ |
| Model reads | Updating a case's KPI data only requires reading `cases/acme-corp.mdx`; adjusting featured ordering only reads the manifest | ✅ |


**Claude Code Prompt:**
```
Implement a case studies showcase page that lists customer success cases, with support for industry filtering and homepage featured ordering.

This page will be continuously updated as the customer base grows. Each case needs to be independently editable. Please design an appropriate file structure.

Requirements:

1. One independent mdx file per case, placed in the cases/ directory, with frontmatter containing:
   - id: string (stable unique id, recommend company slug like "acme-corp")
   - company: string
   - industry: string (corresponds to the industries list in manifest)
   - logo: string (relative path)
   - heroImage: string (relative path, optional)
   - quote: string (customer testimonial)
   - quotePerson: string (attribution, format: Name, Title)
   - status: "visible" | "hidden"
   - kpis: Array<{ metric: string, value: string }> (key metrics, 2-4 items)
   - products: string[] (which product lines were used, optional)

   The mdx body is the detailed case story, and can include challenges, solutions, and results

2. Create manifest.json:
   - featuredOrder: string[] (featured cases shown at the front of the list, in order)
   - industries: string[] (all valid industry categories)
   - cases object: key is id, value contains file and status

3. CaseStudiesPage.tsx:
   - Shows featuredOrder cases first (large card style)
   - Remaining visible cases displayed in a grid
   - Supports industry prop for filtering
   - Hidden cases are not displayed
   - Each case card shows: logo, company, quote, kpis (first 2)

4. Create ops.ts:
   - addCase(meta: CaseMeta, content: string): void
   - hideCase(id: string): void / showCase(id: string): void
   - featureCase(id: string, position?: number): void
   - unfeatureCase(id: string): void
   - reorderFeatured(orderedIds: string[]): void
   - validateManifest(): ValidationResult
     Check: ids unique, file paths exist, logo and heroImage files exist,
     ids in featuredOrder are in cases and have status "visible",
     industry values are in the manifest industries list

5. When done, explain:
   - The full steps to add a new customer case
   - If I want to update the KPI data for a specific case, which file and which field to change
```

---

## 6. Help Center `collection`

**Best for:**
- Product documentation / help center
- FAQ knowledge base
- API documentation entry page
- Support center

**Most likely future edits:**
- Add or update article content
- Adjust article categories and assignments
- Reorder category display order
- Take down outdated articles (archived rather than deleted)

**File structure:**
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

**Manifest example:**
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Article IDs use semantic slugs (`"quick-start"`, `"billing-faq"`); category structure is centrally managed in `categories.json` — immediately legible | ✅ |
| Algorithm edits | `categoryOrder` controls display order; article category membership is a foreign key reference; validate can check category referential integrity | ✅ |
| Model reads | Editing an article's content only requires reading that one `.md` file; adjusting category order only requires reading manifest + `categories.json` | ✅ |


**Claude Code Prompt:**
```
Implement a help center page that displays a categorized list of help articles, with support for keyword search and article status management.

This help center will continuously grow with new articles and category adjustments. Please design a file structure suited for long-term maintenance.

Requirements:

1. One independent md file per article, placed in the corresponding category subdirectory, with YAML frontmatter at the top:
   - id: string (stable unique id)
   - title: string
   - category: string (corresponds to a category id in categories.json)
   - status: "published" | "draft" | "archived"
   - updatedAt: string (last updated date)
   - keywords: string[] (keywords for search)
   - relatedArticles: string[] (list of related article ids, optional)

2. Create categories.json defining all categories:
   [
     { "id": "getting-started", "label": "Getting Started", "description": "...", "icon": "rocket" },
     { "id": "account",         "label": "Account & Billing", "description": "...", "icon": "user" },
     { "id": "advanced",        "label": "Advanced Usage",  "description": "...", "icon": "code" }
   ]

3. Create manifest.json:
   - categoryOrder: string[] (category display order)
   - articles object: key is id, value contains file, category, status

4. HelpCenter.tsx:
   - Reads manifest and categories.json
   - Shows category list in categoryOrder order
   - Shows published articles under each category
   - Supports keyword search (matches title and keywords)
   - Archived / draft articles do not appear in the list
   - Supports clicking an article to show details (reads md file content)

5. Create ops.ts:
   - addArticle(meta: ArticleMeta, content: string): void
     Creates md file (in the corresponding category subdirectory), updates manifest
   - publishArticle(id: string): void
   - archiveArticle(id: string): void
   - moveToCategory(id: string, categoryId: string): void
     Updates manifest and moves the file
   - addCategory(category: CategoryDef, afterId?: string): void
   - reorderCategories(orderedIds: string[]): void
   - validateManifest(): ValidationResult
     Check: article ids unique, file paths exist, category values are in categories.json,
     all ids referenced in relatedArticles exist, category ids unique

6. When done, explain:
   - What steps to add a new article to the "Advanced Usage" category
   - Which file to find if I want to edit article content
   - Which files to change if I want to add a new category
```

---

## Config-Driven

---

## 7. Pricing Page `config-driven`

**Best for:**
- SaaS product pricing pages
- Plan comparison tables
- Enterprise / open-source edition comparisons
- Billing cycle toggle (annual / monthly)

**Most likely future edits:**
- Adjust the price of a specific plan
- Add or hide a feature row
- Adjust the "recommended plan" highlight
- Add an enterprise custom plan

**File structure:**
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

**Manifest example:**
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

Each plan json:
```json
{
  "id": "pro",
  "name": "Pro",
  "description": "Great for growing teams",
  "pricing": {
    "monthly": { "amount": 49, "currency": "USD", "unit": "/ user / month" },
    "annually": { "amount": 39, "currency": "USD", "unit": "/ user / month", "note": "billed annually" }
  },
  "cta": { "label": "Start free 14-day trial", "href": "/signup?plan=pro" },
  "features": {
    "seats":        true,
    "ai-editor":    true,
    "analytics":    "limited",
    "sso":          false,
    "priority-support": false
  }
}
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Plan IDs are `"free"`, `"pro"`, `"enterprise"`; `features.json` centrally defines all feature rows so changing a feature name only requires one edit | ✅ |
| Algorithm edits | `planOrder` stores only IDs; `highlightedPlan` is an independent field (not positional logic); feature IDs are `primary_key` — plan files use feature IDs as object keys | ✅ |
| Model reads | Changing Pro plan price only requires reading `plans/pro.json`; adding a new feature row only changes `features.json` and relevant plan files | ✅ |


**Claude Code Prompt:**
```
Implement a pricing page that displays a plan comparison table, with support for monthly/annual price toggling and a highlighted recommended plan.

This pricing page will be frequently adjusted as the product evolves — changing prices, adding feature rows, switching the recommended plan. Please design a file structure that allows each plan to be edited independently.

Requirements:

1. One independent json file per plan, placed in the plans/ directory, containing:
   - id: string (stable unique id)
   - name: string
   - description: string
   - pricing object: stores amount, currency, unit, note per billing cycle
   - cta: { label, href }
   - features object: key is feature id, value is true | false | "limited" | string (specific quantity like "5 seats")

2. Create features.json defining all feature rows (not repeated in each plan file):
   [
     { "id": "seats",            "label": "Seats",           "category": "Basic",    "status": "visible" },
     { "id": "ai-editor",        "label": "AI Editor",       "category": "Features", "status": "visible" },
     { "id": "analytics",        "label": "Analytics",       "category": "Features", "status": "visible" },
     { "id": "sso",              "label": "SSO Login",       "category": "Security", "status": "visible" },
     { "id": "priority-support", "label": "Priority Support","category": "Support",  "status": "hidden"  }
   ]

3. Create manifest.json:
   - planOrder: string[] (plan display order, typically low to high)
   - highlightedPlan: string (the id of the highlighted recommended plan)
   - billingCycles: string[]
   - defaultCycle: string
   - plans object: key is id, value contains file and status

4. PricingPage.tsx:
   - Reads manifest, all plan jsons, and features.json
   - Renders a plan comparison table with plans as columns and features as rows
   - Supports billingCycle toggle (client-side state)
   - highlightedPlan gets visual distinction (recommended badge + border highlight)
   - feature value true shows a checkmark, false shows an X, "limited" shows a tilde, string is displayed directly

5. Create ops.ts:
   - addPlan(plan: PlanData): void
   - hidePlan(id: string): void / showPlan(id: string): void
   - setHighlightedPlan(id: string): void
   - addFeature(feature: FeatureDef): void
   - hideFeature(id: string): void (hides from comparison table, does not delete data)
   - setPlanFeatureValue(planId: string, featureId: string, value: boolean | string): void
   - validateManifest(): ValidationResult
     Check: plan ids unique, file paths exist, highlightedPlan is in plans and visible,
     all feature ids in plan features are in features.json

6. When done, explain:
   - Which file and which field to change to update the Pro plan price
   - How to hide the "Priority Support" row while keeping the data
   - Which field controls the recommended plan highlight
```

---

## 8. Dashboard Page `config-driven`

**Best for:**
- Data dashboards / Analytics homepages
- Operations monitoring centers
- User home pages (with customizable widgets)
- Admin back-office overview pages

**Most likely future edits:**
- Adjust widget position and size
- Temporarily take down a widget (data source under maintenance)
- Show different widget sets for different roles
- Add a new data widget

**File structure:**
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

**Manifest example:**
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Widget IDs like `"revenue-chart"`, `"active-users"` are semantic; layout JSON's `widgetId` references are immediately readable | ✅ |
| Algorithm edits | `widgets` object is O(1) lookup; disabling/enabling a widget doesn't affect others; layout file and widget definitions are separated — layout changes don't require modifying widget content | ✅ |
| Model reads | Modifying a widget's data source config only requires reading that widget's JSON; adjusting layout only requires reading the layout JSON | ✅ |


**Claude Code Prompt:**
```
Implement a dashboard page that displays multiple data widgets, with support for widget enable/disable, layout adjustments, and role-based filtering.

This dashboard will grow with the business by adding new widgets and adjusting layouts. Please design an extensible file structure.

Requirements:

1. One independent json file per widget, placed in the widgets/ directory, containing:
   - id: string (stable unique id)
   - title: string
   - type: "chart" | "stat" | "table" | "list" (determines which rendering component to use)
   - dataSource: { endpoint: string, refreshInterval?: number } (data fetching config)
   - config: object (type-specific widget config, e.g. chartType, columns, etc.)
   - status: "active" | "disabled"
   - roles: string[] (which roles can see it; ["all"] means visible to everyone)

2. Create layouts/default.json defining the widget layout:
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

3. Create manifest.json:
   - defaultLayout: string (which layout file to use by default)
   - widgets object: key is id, value contains file and status

4. Dashboard.tsx:
   - Reads manifest and the layout json for defaultLayout
   - Renders by layout rows, skipping widgets with status "disabled"
   - Filters widgets by current user role
   - Each type maps to an independent sub-component (ChartWidget, StatWidget, etc.)
   - Sub-components fetch data from widget json's dataSource; config controls display details

5. Create ops.ts:
   - addWidget(widget: WidgetData): void
   - disableWidget(id: string): void / enableWidget(id: string): void
   - addToLayout(widgetId: string, rowId: string, colSpan: number): void
   - removeFromLayout(widgetId: string): void
   - moveWidget(widgetId: string, targetRowId: string, position: number): void
   - setWidgetRoles(id: string, roles: string[]): void
   - validateManifest(): ValidationResult
     Check: widget ids unique, file paths exist, all widgetIds in layout are in manifest widgets

6. When done, explain:
   - How to temporarily take down a widget (data source under maintenance), and whether the data will be deleted
   - What files to create and what configs to change when adding a new widget
```

---

## 9. Settings Center `config-driven`

**Best for:**
- App settings pages (account, notifications, security, etc.)
- User preference configuration centers
- In-product configuration panels
- Admin console settings pages

**Most likely future edits:**
- Add a new setting item
- Adjust the grouping of a setting item
- Update the description text for a setting item (long description)
- Hide an experimental setting

**File structure:**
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

**Manifest example:**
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

Each group json:
```json
{
  "id": "security",
  "label": "Security Settings",
  "description": "Manage account security and login methods",
  "icon": "shield",
  "items": [
    {
      "id": "two-factor-auth",
      "label": "Two-Factor Authentication",
      "type": "toggle",
      "defaultValue": false,
      "descriptionFile": "../descriptions/two-factor-auth.md",
      "status": "visible"
    },
    {
      "id": "session-timeout",
      "label": "Session Timeout",
      "type": "select",
      "options": [
        { "value": "30m", "label": "30 minutes" },
        { "value": "1h",  "label": "1 hour"     },
        { "value": "8h",  "label": "8 hours"    }
      ],
      "defaultValue": "1h",
      "status": "visible"
    }
  ]
}
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Group IDs like `"account"`, `"security"` are semantic; item IDs are globally unique; longer descriptions live in independent `.md` files under `descriptions/` | ✅ |
| Algorithm edits | `groupOrder` stores only IDs; moving a setting item only changes that group's JSON — doesn't affect other groups; validate checks global uniqueness of item IDs | ✅ |
| Model reads | Editing a setting's description only requires reading the corresponding `.md` file; adding a setting only changes the relevant group JSON | ✅ |


**Claude Code Prompt:**
```
Implement a settings center page that displays grouped setting items, supports various input types, and allows independent management of each setting item.

This settings page will continuously grow with new and adjusted settings as the product evolves. Please design a file structure suited for long-term maintenance.

Requirements:

1. One independent json file per settings group, placed in the groups/ directory, containing:
   - id: string (stable unique id)
   - label: string
   - description: string
   - icon: string (icon name)
   - items: SettingItem[]

2. SettingItem format:
   - id: string (globally unique id, not repeated across any group)
   - label: string
   - type: "toggle" | "select" | "input" | "radio" | "multiselect"
   - defaultValue: any
   - options: Array<{ value, label }> (only needed for select, radio, multiselect)
   - descriptionFile: string (optional, relative path to a md file under descriptions/, for longer explanations)
   - description: string (optional, short description written directly in the json)
   - status: "visible" | "hidden"
   - experimental: boolean (optional, marks the setting as experimental)

3. Longer setting descriptions (more than 2 sentences) go in md files under descriptions/ and are referenced via the descriptionFile field

4. Create manifest.json:
   - groupOrder: string[] (group display order)
   - groups object: key is id, value contains file and status

5. SettingsCenter.tsx:
   - Reads manifest and each group json
   - Renders groups in groupOrder (sidebar navigation + main content area)
   - Does not render hidden groups or hidden items
   - Selects the appropriate input component based on type
   - Experimental settings display an "experimental" badge
   - If an item has descriptionFile, reads the md and renders it as description text

6. Create ops.ts:
   - addSettingItem(groupId: string, item: SettingItem): void
   - hideSettingItem(itemId: string): void / showSettingItem(itemId: string): void
   - moveItemToGroup(itemId: string, targetGroupId: string): void
   - addGroup(group: GroupData, afterId?: string): void
   - reorderGroups(orderedIds: string[]): void
   - validateManifest(): ValidationResult
     Check: group ids unique, item ids globally unique across all groups,
     file paths exist, md files referenced by descriptionFile exist,
     all ids in groupOrder are in groups

7. When done, explain:
   - Which file to change to add a new setting item to the "Security Settings" group
   - Where to put a setting item's description text if it is very long
   - How to hide an experimental setting without deleting it
```

---

## Workflow

---

## 10. Onboarding Flow `workflow`

**Best for:**
- New user onboarding flows
- Product activation / configuration wizards
- Installation / deployment wizards
- SaaS trial period onboarding

**Most likely future edits:**
- Reorder onboarding steps
- Edit the copy or instructions for a step
- Add / remove an onboarding step
- Show different step sets for different user roles

**File structure:**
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

**Manifest example:**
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Step IDs like `"welcome"`, `"connect-account"` are semantic; `required` field intuitively marks mandatory steps; runtime user progress is separated from manifest | ✅ |
| Algorithm edits | `stepOrder` stores only IDs; disabling/reordering steps doesn't affect other step files; validate can check that required steps aren't disabled | ✅ |
| Model reads | Editing a step's guidance copy only requires reading that one `.md` file; adjusting step order only requires reading the manifest | ✅ |


**Claude Code Prompt:**
```
Implement an onboarding flow that guides new users through the product's core setup steps.

This onboarding flow will be continuously adjusted as the product evolves. Please design a file structure that allows each step to be edited independently.

Important constraint: manifest only manages step structure and metadata. Runtime user progress (current step, completed steps) must be stored in separate runtime state (e.g. localStorage or API) — do not mix it into the manifest.

Requirements:

1. One independent md file per step, placed in the steps/ directory, with frontmatter containing:
   - id: string (stable unique id)
   - title: string
   - subtitle: string (optional, step subtitle)
   - estimatedTime: string (e.g. "About 2 minutes")
   - required: boolean
   - persona: "all" | "developer" | "manager" (which users see this step)

   The md body is the detailed instructions and guidance for the step, supporting Markdown format

2. Create manifest.json:
   - flowId: string (unique id for the entire flow)
   - stepOrder: string[] (step render order)
   - steps object: key is id, value contains file, status (active/disabled), required

3. OnboardingFlow.tsx:
   - Reads manifest, renders progress bar and step content in stepOrder order
   - Skips disabled steps (not shown in progress bar)
   - Filters steps based on current persona prop
   - Runtime progress (currentStep, completedSteps) stored in localStorage, keyed by flowId
   - Ability to skip non-required steps (show "Skip" button)
   - Supports returning to any already-completed step

4. Create ops.ts:
   - addStep(step: StepMeta, content: string, afterId?: string): void
   - disableStep(id: string): void / enableStep(id: string): void
   - moveStep(id: string, afterId: string | null): void
   - setRequired(id: string, required: boolean): void
   - reorderSteps(orderedIds: string[]): void
   - resetUserProgress(flowId: string): void (clears progress from localStorage)
   - validateManifest(): ValidationResult
     Check: step ids unique, file paths exist, all ids in stepOrder are in steps,
     all ids in stepOrder have status "active" (disabled ones should not appear in stepOrder)

5. When done, explain:
   - What steps to take to add a new onboarding step
   - How to temporarily disable a step (e.g. a feature is taken down), and whether user progress is affected
   - Where runtime progress is stored, and how to reset a user's progress
```

---

## 11. Form Builder `workflow`

**Best for:**
- Multi-step surveys
- User application / registration forms
- In-product configuration forms
- Dynamic forms with conditional display logic

**Most likely future edits:**
- Add / remove form fields
- Reorder fields or sections
- Edit field label or placeholder text
- Add conditional display logic (show B only when A equals X)

**File structure:**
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

**Manifest example:**
```json
{
  "formId": "signup-survey",
  "title": "Tell us about yourself",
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

Each section json:
```json
{
  "id": "about-your-team",
  "title": "About Your Team",
  "description": "Help us understand your team size and needs",
  "fieldOrder": ["team-size", "use-case"]
}
```

Each field json:
```json
{
  "id": "team-size",
  "label": "Team Size",
  "type": "radio",
  "required": true,
  "options": [
    { "value": "1",    "label": "Just me" },
    { "value": "2-10", "label": "2-10 people" },
    { "value": "11-50","label": "11-50 people" },
    { "value": "50+",  "label": "50+ people" }
  ],
  "visibleWhen": null
}
```

A field with conditional display:
```json
{
  "id": "enterprise-contact",
  "label": "Enterprise Contact",
  "type": "input",
  "required": false,
  "visibleWhen": {
    "fieldId": "team-size",
    "operator": "equals",
    "value": "50+"
  }
}
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Field IDs like `"company-name"`, `"team-size"` are semantic; sections organize fields into groups; `visibleWhen` references field IDs for conditional logic | ✅ |
| Algorithm edits | `fields` object is O(1) lookup; moving a field to another section only changes that section's `fieldOrder` array; validate checks global uniqueness of field IDs | ✅ |
| Model reads | Modifying a field's options only requires reading that field's JSON; adjusting section order only requires reading the manifest | ✅ |


**Claude Code Prompt:**
```
Implement a form builder that supports multi-section forms, multiple input types, and conditional display logic.

This form will be continuously modified with field changes as the business evolves. Please design a file structure that allows each field to be edited independently.

Requirements:

1. One independent json file per field, placed in the fields/ directory, containing:
   - id: string (stable unique id)
   - label: string
   - type: "input" | "textarea" | "radio" | "checkbox" | "select" | "multiselect" | "date"
   - required: boolean
   - placeholder: string (optional)
   - helpText: string (optional, hint text below the field)
   - options: Array<{ value, label }> (only needed for radio, checkbox, select, multiselect)
   - validation: { minLength?, maxLength?, pattern?, message? } (optional)
   - visibleWhen: null | { fieldId, operator, value }
     operator supports: equals / not-equals / contains / is-empty / is-not-empty

2. One independent json file per section, placed in the sections/ directory, containing:
   - id: string
   - title: string
   - description: string (optional)
   - fieldOrder: string[] (field ids in this section, controls order)

3. Create manifest.json:
   - formId: string
   - title: string
   - sectionOrder: string[]
   - sections object: key is id, value contains file and status
   - fields object: key is id, value contains file and status (visible/hidden)

4. FormBuilder.tsx:
   - Reads manifest, each section json, and each field json
   - Renders sections in sectionOrder order
   - Renders fields in each section in fieldOrder order
   - Does not render hidden sections or fields
   - Evaluates visibleWhen conditions to dynamically show/hide fields
   - On form submit, outputs a data object keyed by field id

5. Create ops.ts:
   - addField(field: FieldData, sectionId: string, afterFieldId?: string): void
   - moveField(fieldId: string, targetSectionId: string, afterFieldId?: string): void
   - hideField(id: string): void / showField(id: string): void
   - setRequired(id: string, required: boolean): void
   - setVisibleWhen(id: string, condition: VisibleWhenCondition | null): void
   - addSection(section: SectionData, afterId?: string): void
   - reorderSections(orderedIds: string[]): void
   - validateManifest(): ValidationResult
     Check: field ids globally unique, section ids unique,
     field ids in section fieldOrder are all in manifest fields,
     fieldId referenced in visibleWhen exists,
     each field appears in only one section's fieldOrder,
     file paths exist

6. When done, explain:
   - What steps to add a new field to the "About Your Team" section
   - Which field to configure if I want a field to only show after another field has a specific value selected
   - Will hidden field data be collected in the submission result
```

---

## Universal Constraint Prompt

Before starting any AI-agent-editable UI project, you can copy the following constraint prompt to the beginning of a Claude Code conversation:

```
This UI will be repeatedly edited by humans and AI agents, so don't just optimize for one-time generation.

Follow these structural principles:
1. Do not hardcode all content in a single TSX/JSX file
2. Copy that is frequently edited goes in md/mdx files
3. Objects that are frequently reordered, hidden, or referenced go in independent json/mdx files (one file per object)
4. Use manifest.json to manage order, status, and file references — manifest is the "table of contents" for the entire structure
5. Each object has a stable string id; do not use array index, title, or label as identity
6. Rendering components read content from manifest and files; do not hardcode order or copy inside the component
7. Provide ops/helper functions: move, hide, show, validate
8. validate checks file existence, id uniqueness, and referential integrity — treat it as a filesystem foreign key constraint
9. Make it possible for a person to quickly find the object they want to change by looking at the filename in their editor
10. When done, explain: for each type of future change, which file should be edited
```

---

## 12. Checkout / Purchase Flow `workflow`

**Best for:** E-commerce checkout, SaaS upgrade purchases, multi-step payments, enterprise procurement flows

**Most likely future edits:** Reorder steps, add an upsell step, hide the coupon module, edit per-step copy, differentiate B2B/B2C flows

**File structure:**
```
checkout-flow/
├── manifest.json          # steps, sequence, modules
├── steps/
│   ├── cart.md
│   ├── shipping.md
│   ├── payment.md
│   └── confirmation.md
├── modules/
│   ├── coupon.json        # optional module, independent toggle
│   └── upsell.json
├── ops.ts
└── CheckoutFlow.tsx
```

**Manifest example:**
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Step IDs like `"cart-review"`, `"payment"` are semantic; validation rules for each step are explicitly defined in step JSON — immediately readable | ✅ |
| Algorithm edits | `stepOrder` stores only IDs; skipping or disabling a step doesn't affect other steps; validate can check required steps aren't skipped | ✅ |
| Model reads | Editing a step's copy or validation rules only requires reading that step JSON; checkout flow configuration is separated from step content | ✅ |


**Claude Code Prompt:**
```
Implement a checkout flow where each step and each optional module can be independently controlled.

Requirements:
1. Each step's description copy is an independent markdown file under steps/
2. manifest.json manages the steps object (id, file, status, required), sequence array, and modules object
3. Optional modules (coupon, upsell, etc.) use independent json files under modules/ and are toggled via status
4. Each step has a stable string id; do not use array position
5. CheckoutFlow.tsx renders steps in sequence order and renders status=visible modules at appropriate positions
6. User's current step state is stored in runtime state, not written back to manifest
7. Provide moveStep(id, afterId), hideModule(id), showModule(id), validateCheckoutFlow()
8. validateCheckoutFlow checks: required steps cannot be hidden, all ids in sequence exist, module ids unique
9. When done, explain: to hide the coupon module for enterprise users, which file and which field to change
```

---

## 13. AI Chat Prompt Presets `prompt-library`

**Best for:** AI assistant configuration pages, system prompt management, role preset libraries, product built-in AI features

**Most likely future edits:** Add a new preset, edit a system prompt, adjust categories, hide experimental presets, restore a previous proposal

**File structure:**
```
ai-chat/
├── manifest.json
├── presets/
│   ├── writing-coach.md      # frontmatter: id, title, category, status
│   ├── code-reviewer.md      # body is the system prompt
│   └── product-strategist.md
├── branches/
│   └── proposal-a.json       # conversation branch metadata
└── ChatApp.tsx
```

**Manifest example:**
```
// presets/writing-coach.md:
---
id: writing-coach
title: Writing Coach
category: writing
status: visible
---
You are a professional writing coach focused on helping users... (system prompt body)

// manifest.json:
{
  "presetOrder": ["writing-coach", "code-reviewer", "product-strategist"],
  "categories": ["writing", "coding", "product"],
  "activePresetId": "writing-coach"
}
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Preset IDs like `"code-review"`, `"summarize"` are semantic; category grouping gives a clear overview | ✅ |
| Algorithm edits | `presets` object is O(1) lookup; adding/hiding a preset doesn't affect other preset files; category is a foreign key reference that validate can check | ✅ |
| Model reads | Editing a preset's prompt content only requires reading that preset's file; adjusting category order only reads the manifest | ✅ |


**Claude Code Prompt:**
```
Implement an AI chat app with prompt presets, where preset content must be independently editable.

Requirements:
1. Each preset is an independent markdown file under presets/, with frontmatter containing id, title, category, status — the body is the full system prompt
2. manifest.json manages presetOrder, categories enum, and activePresetId
3. Each preset has a stable string id (e.g. "writing-coach"); do not use array position
4. Conversation branches use independent json files under branches/ (id, name, createdAt, description)
5. ChatApp.tsx reads the md file content corresponding to activePresetId and uses it as the system prompt
6. Presets with status=hidden are not shown in the selector, but files are kept
7. Provide validatePresets(): ids unique, category is in the enum, status values are valid
8. Implement branch switching: restore corresponding conversation metadata via branch id
9. When done, explain: to edit the "Writing Coach" system prompt, which file to change
```

---

## 14. Template Gallery `prompt-library`

**Best for:** Prompt template libraries, design system starters, project scaffolding, reusable content block libraries

**Most likely future edits:** Add a new template, edit template content, filter by category, reorder featured templates, hide draft templates

**File structure:**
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

**Manifest example:**
```
// templates/landing-page-prompt.md:
---
id: landing-page-prompt
title: Landing Page Structured Prompt
category: marketing
status: published
featured: true
---
Implement a marketing landing page... (template body)

// manifest.json:
{
  "featuredOrder": ["landing-page-prompt", "pricing-page-prompt"],
  "defaultSort": "category"
}
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Template IDs use semantic slugs; category grouping is clear; each template's preview and actual content are in independent files | ✅ |
| Algorithm edits | `templateOrder` stores only IDs; hiding a template doesn't delete the file; category is a foreign key reference that validate checks | ✅ |
| Model reads | Modifying a template's content only requires reading that file; adjusting recommended order only reads the manifest | ✅ |


**Claude Code Prompt:**
```
Implement a template / prompt gallery where template content must be independently editable.

Requirements:
1. Each template is an independent markdown file under templates/, with frontmatter containing id, title, category, status, featured — the body is the template content
2. categories.json manages categories (id, name, order)
3. manifest.json manages featuredOrder and defaultSort strategy
4. Each template has a stable string id; do not use array position
5. Templates with status=draft are not shown in the default list, but files are kept
6. TemplateGallery.tsx supports filtering by category, with featured items pinned to the top
7. Provide a copy function: clicking "Copy" writes the template body to the clipboard
8. Provide validateTemplates(): ids unique, category exists in categories.json
9. When done, explain: to add a new FAQ page template, which files to create or modify
```

---

## 15. Documentation Landing Page `content-section`

**Best for:** Product documentation entry points, developer portal homepages, API docs navigation pages, technical documentation category pages

**Most likely future edits:** Reorder categories, add a new documentation entry, hide an incomplete category, edit a category description

**File structure:**
```
docs-home/
├── manifest.json
├── categories/
│   ├── getting-started.md
│   ├── api-reference.md
│   └── guides.md
└── DocsHomePage.tsx
```

**Manifest example:**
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Section IDs like `"quick-start"`, `"api-reference"` are semantic; each section's links and description live in `.md` files | ✅ |
| Algorithm edits | `sequence` stores only IDs; hide/show a section doesn't affect others; validate checks all referenced paths exist | ✅ |
| Model reads | Editing a section's description only requires reading that `.md` file; adjusting order only reads the manifest | ✅ |


**Claude Code Prompt:**
```
Implement a docs landing page, designed with structure in mind for future documentation expansion.

Requirements:
1. Each category's introductory copy is an independent markdown file under categories/
2. manifest.json manages the categories object (id, file, status, links array) and categoryOrder
3. The links array stores the doc ids under that category (for navigation and validation)
4. Categories with status=draft are not rendered, but files are kept
5. DocsHomePage.tsx renders the corresponding markdown content and links in categoryOrder order
6. Provide moveCategory(id, afterId), hideCategory(id), validateDocsHome()
7. validateDocsHome checks: whether doc ids in the links array point to actually existing doc pages (path check)
8. When done, explain: to add a new "Integrations" category, which files to create or modify
```

---

## 16. Analytics Report Page `config-driven`

**Best for:** Data analysis reports, weekly operations reports, user behavior analysis, KPI dashboard reports

**Most likely future edits:** Reorder sections, replace a chart, edit metric explanation copy, hide an analysis module, generate different versions of a report

**File structure:**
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

**Manifest example:**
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Widget IDs like `"dau-trend"`, `"conversion-funnel"` are semantic; data source configuration in widget JSON is human-readable | ✅ |
| Algorithm edits | `widgetOrder` stores only IDs; disabling a widget doesn't affect others; layout is separated from widget definitions | ✅ |
| Model reads | Modifying a chart's configuration only requires reading that widget JSON; adjusting report layout only reads layout/manifest | ✅ |


**Claude Code Prompt:**
```
Implement an analytics report page with report content and chart configuration separated.

Requirements:
1. Narrative sections (analysis commentary, summary, conclusion) use independent md files
2. Chart sections use independent json files containing chart type, data source, and config
3. manifest.json manages the sections object (id, file, type, status) and sectionOrder
4. Each section has a stable string id; do not use array position
5. Sections with status=hidden are not rendered, but files are kept (used to generate different audience versions)
6. ReportPage.tsx selects the appropriate rendering component based on section type (NarrativeBlock / ChartBlock)
7. Provide moveSection(id, afterId), hideSection(id), validateReport()
8. validateReport checks: ids unique, files exist, type values are valid (narrative/chart/table)
9. When done, explain: if an analyst wants to edit the "User Retention" commentary text, which file to change
```

---

## 17. Component Gallery / Design System Docs `collection`

**Best for:** Component library documentation, design system showcase pages, UI Kit references, internal design system sites

**Most likely future edits:** Add component documentation, edit usage examples, reorder display, hide incomplete components, add variant demos for a component

**File structure:**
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

**Manifest example:**
```
// components/button.mdx:
---
id: button
title: Button
status: stable
category: actions
exampleRefs: [button-basic, button-loading]
---
The Button component is used to trigger actions... (documentation body)

// manifest.json:
{
  "componentOrder": ["button", "card", "modal"],
  "categories": ["actions", "layout", "feedback"],
  "statusOptions": ["stable", "beta", "deprecated", "draft"]
}
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Component IDs like `"button"`, `"modal"` are semantic; category grouping matches design system taxonomy | ✅ |
| Algorithm edits | `components` object is O(1) lookup; adding a component only requires adding a file and updating the manifest — doesn't affect other components | ✅ |
| Model reads | Viewing/editing a component's API documentation only requires reading that file; adjusting category order only reads the manifest | ✅ |


**Claude Code Prompt:**
```
Implement a design system docs page where component documentation can be independently edited.

Requirements:
1. Each component's documentation is an independent mdx file under components/, with frontmatter containing id, title, status, category, and an exampleRefs array
2. Each example is an independent tsx file under examples/, with an id corresponding to the frontmatter's exampleRefs
3. manifest.json manages componentOrder, categories enum, and statusOptions enum
4. Components with status=draft are not shown by default; components with status=deprecated are shown but marked with a warning
5. DesignSystemPage.tsx renders per manifest and supports filtering by category
6. Provide validateDesignDocs(): files referenced by exampleRefs actually exist, category is in the enum, ids unique
7. When done, explain: to add a new "disabled" state example for the Button component, which files to create or modify
```

---

## 18. Email Template Builder `workflow`

**Best for:** Marketing email template management, transactional email design, email A/B testing, email content operations

**Most likely future edits:** Edit a block's copy, reorder blocks, hide the promotional block, replace a CTA, generate different versions

**File structure:**
```
email-template/
├── manifest.json
├── blocks/
│   ├── header.md
│   ├── intro.md
│   ├── offer.md
│   └── footer.md
├── variables.json           # replaceable variable definitions
└── EmailPreview.tsx
```

**Manifest example:**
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Block IDs like `"header"`, `"promo-banner"` are semantic; each block's copy is in an independent file | ✅ |
| Algorithm edits | `sequence` stores only IDs; swapping/hiding email blocks doesn't affect other blocks; validate checks referential integrity | ✅ |
| Model reads | Editing header copy only requires reading the header file; adjusting email structure only reads the manifest | ✅ |


**Claude Code Prompt:**
```
Implement an email template builder where each block can be independently edited and controlled.

Requirements:
1. Each email block is an independent markdown file under blocks/
2. manifest.json manages the blocks object (id, file, type, status) and sequence array
3. variables.json defines replaceable variables (e.g. {{firstName}}, {{productName}}), containing id, label, defaultValue
4. sequence only includes currently active blocks; hidden blocks keep their files but are not in the sequence
5. EmailPreview.tsx renders blocks in sequence order and replaces variable placeholders
6. Provide moveBlock(id, afterId), hideBlock(id), showBlock(id), validateEmailTemplate()
7. validateEmailTemplate checks: ids unique, files exist, all ids in sequence are in blocks
8. Provide a preview feature that fills variables with defaultValue from variables.json
9. When done, explain: for a marketer who wants to hide the offer block to generate a non-promotional version, which file to change
```

---

## 19. User Profile Page `config-driven`

**Best for:** User home pages, author pages, public profiles, designer portfolio pages

**Most likely future edits:** Reorder sections, hide a section, add editable fields, differentiate public/private sections, edit empty state copy

**File structure:**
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

**Manifest example:**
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

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Section IDs like `"bio"`, `"projects"`, `"experience"` are semantic; which sections are publicly visible is controlled by the `status` field | ✅ |
| Algorithm edits | `sectionOrder` stores only IDs; showing/hiding a section only changes `status` — doesn't affect other sections' content files | ✅ |
| Model reads | Editing bio content only requires reading the bio file; profile configuration and section content are completely separated | ✅ |


**Claude Code Prompt:**
```
Implement a user profile page where sections can be independently controlled and edited.

Requirements:
1. Each section chooses a file format based on content type: long copy uses md, structured data uses json
2. manifest.json manages the sections object (id, file, type, visibility, status) and sectionOrder
3. visibility distinguishes public/private (private sections are only visible to the profile owner)
4. Sections with status=hidden are not rendered, but files are kept
5. ProfilePage.tsx renders in sectionOrder order and controls private section visibility based on current user vs guest
6. empty-states.md centrally manages the empty state copy for each section
7. Provide moveSection(id, afterId), toggleVisibility(id), validateProfilePage()
8. validateProfilePage checks: ids unique, type values valid, visibility values valid
9. When done, explain: to move the Projects section before Bio, which file and which field to change
```

---

## 20. Admin List / Resource Management `config-driven`

**Best for:** Admin user lists, resource management tables, content moderation pages, data management dashboards

**Most likely future edits:** Reorder table columns, hide columns, add row actions, edit filters, change empty state copy, add new bulk actions

**File structure:**
```
admin-users/
├── manifest.json
├── columns.json             # column definitions
├── filters.json             # filter options
├── actions.json             # row actions + bulk actions
├── copy/
│   ├── empty-state.md
│   └── delete-confirmation.md
└── AdminUsersPage.tsx
```

**Manifest example:**
```json
{
  "resource": "users",
  "columnsFile": "columns.json",
  "filtersFile": "filters.json",
  "actionsFile": "actions.json"
}

// columns.json (excerpt):
[
  { "id": "name",       "label": "Name",       "visible": true,  "sortable": true,  "width": "200px" },
  { "id": "email",      "label": "Email",      "visible": true,  "sortable": true,  "width": "240px" },
  { "id": "created-at", "label": "Joined",     "visible": true,  "sortable": true,  "width": "160px" },
  { "id": "last-login", "label": "Last Login", "visible": false, "sortable": true,  "width": "160px" }
]
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Column IDs like `"email"`, `"created-at"` are semantic; filter IDs like `"status-filter"` are immediately clear | ✅ |
| Algorithm edits | Columns/filters objects are each O(1) lookup; hiding/showing a column doesn't affect data; `columnOrder` stores only IDs | ✅ |
| Model reads | Adjusting a column's display config only requires reading the columns config; adding a new filter only changes the filters config | ✅ |


**Claude Code Prompt:**
```
Implement an admin resource management page with columns, filters, and actions separated into config files.

Requirements:
1. columns.json manages all columns (id, label, visible, sortable, width)
2. filters.json manages filter options (id, label, type, options)
3. actions.json manages row actions and bulk actions (id, label, icon, confirmRequired)
4. Long copy (empty state, confirmation dialog text) goes in independent markdown files under copy/
5. Each config item has a stable string id; do not use array position
6. AdminUsersPage.tsx reads these configs to render the table
7. Provide moveColumn(id, afterId), hideColumn(id), showColumn(id), validateAdminPage()
8. validateAdminPage checks: column/filter/action ids globally unique, actions with confirmRequired have a corresponding confirmation copy file in copy/
9. When done, explain: to add a new "Ban User" row action, which files to modify
```

---

## 21. Workflow Builder `config-driven`

**Best for:** Automation flow designers, Trigger-Action configuration, no-code workflows, agent task orchestration

**Most likely future edits:** Add a node, edit trigger/action config, hide disabled nodes, validate node connections, allow an agent to precisely edit a specific step

**File structure:**
```
workflow-builder/
├── manifest.json
├── nodes/
│   ├── trigger-new-lead.json
│   ├── action-send-email.json
│   └── condition-has-budget.json
├── edges.json               # node connection relationships
├── nodeRegistry.ts          # type → component mapping
├── ops.ts
└── WorkflowBuilder.tsx
```

**Manifest example:**
```json
{
  "workflowId": "lead-nurture",
  "name": "Lead Nurture Flow",
  "status": "active"
}

// nodes/action-send-email.json:
{
  "id": "action-send-email",
  "type": "action",
  "label": "Send Email",
  "status": "enabled",
  "config": { "templateId": "welcome-email", "delay": "1d" }
}

// edges.json:
[
  { "id": "e1", "source": "trigger-new-lead", "target": "condition-has-budget" },
  { "id": "e2", "source": "condition-has-budget", "target": "action-send-email" }
]
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Node IDs like `"trigger-webhook"`, `"filter-condition"` are semantic; edges reference node IDs via `sourceId`/`targetId` — not positions | ✅ |
| Algorithm edits | `nodes` object is O(1) lookup; adding/removing a node only updates nodes and related edges; node positions and connection relationships are separated | ✅ |
| Model reads | Modifying a node's configuration only requires reading that node file; checking workflow connections only reads the edges config | ✅ |


**Claude Code Prompt:**
```
Implement a workflow builder where each node and connection relationship can be independently managed.

Requirements:
1. Each node is an independent json file under nodes/, containing id, type, label, status, and a config object
2. edges.json manages all connections (id, source node id, target node id)
3. manifest.json manages workflow metadata (id, name, status)
4. nodeRegistry.ts maps node.type to the corresponding rendering and execution component
5. node status supports enabled / disabled / draft
6. WorkflowBuilder.tsx reads all node files and edges.json to render the flow diagram
7. Provide addNode(node), updateNodeConfig(id, config), disableNode(id), validateWorkflow()
8. validateWorkflow checks: node ids unique, source/target ids in edges all exist, type is in the registry
9. When done, explain: to change the "Send Email" node's template from welcome-email to follow-up-email, which file to change
```

---

## 22. Changelog / Release Notes `collection`

**Best for:** Product update logs, version release notes, What's New pages, API change records

**Most likely future edits:** Add a release, edit a release note, filter by version/tag, hide draft releases

**File structure:**
```
changelog/
├── manifest.json
├── releases/
│   ├── 2026-06-12.mdx      # frontmatter: id, date, version, status, tags
│   ├── 2026-05-15.mdx
│   └── 2026-05-01.mdx
└── ChangelogPage.tsx
```

**Manifest example:**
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
## New Features
- Support for manifest.json structured management... (body)

// manifest.json:
{
  "defaultSort": "date-desc",
  "tagOptions": ["feature", "fix", "improvement", "breaking", "deprecation"]
}
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Entry IDs like `"v2-1-0"`, `"2026-06-hotfix"` use semantic version/date slugs; `tags` field marks change type — immediately readable | ✅ |
| Algorithm edits | `entries` object is O(1) lookup; `entryOrder` controls display order; pinning/unpinning an entry doesn't affect others | ✅ |
| Model reads | Editing a version's release notes only requires reading that file; adjusting pinned order only reads the manifest | ✅ |


**Claude Code Prompt:**
```
Implement a changelog page where each release can be independently maintained.

Requirements:
1. Each release is an independent mdx file under releases/, with frontmatter containing id, date, version, status, tags, breaking
2. manifest.json manages the defaultSort strategy and tagOptions enum
3. Each release has a stable string id (format like "release-2026-06-12"); do not use array position
4. Releases with status=draft are not shown, but files are kept
5. ChangelogPage.tsx reads all release frontmatter, sorts by defaultSort, supports filtering by tag
6. Releases with breaking=true display a prominent warning badge
7. Provide validateChangelog(): ids unique, date format is valid, all tags are in the tagOptions enum
8. When done, explain: to publish a new version release note, which files to create or modify
```

---

## 23. Course / Lesson Page `workflow`

**Best for:** Online courses, tutorial sequences, step-by-step learning paths, internal training materials

**Most likely future edits:** Reorder lessons, add a module, hide draft lessons, edit lesson content, allow teachers to edit directly

**File structure:**
```
course/
├── manifest.json
├── modules/
│   ├── intro.json            # references lesson ids
│   └── advanced.json
├── lessons/
│   ├── what-is-ai.mdx       # frontmatter: id, title, module, status, duration
│   ├── prompt-basics.mdx
│   └── agent-workflows.mdx
├── quizzes/
│   └── prompt-basics.json   # linked via lesson id
└── CoursePage.tsx
```

**Manifest example:**
```
// lessons/prompt-basics.mdx:
---
id: prompt-basics
title: Prompt Basics
module: intro
status: published
duration: "15min"
quizRef: prompt-basics-quiz
---
Lesson content...

// modules/intro.json:
{
  "id": "intro",
  "title": "Introduction Module",
  "lessonOrder": ["what-is-ai", "prompt-basics"]
}

// manifest.json:
{ "moduleOrder": ["intro", "advanced"] }
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Module IDs like `"intro"`, `"advanced"` and lesson IDs like `"what-is-x"`, `"hands-on"` are semantic; the nested structure is intuitive | ✅ |
| Algorithm edits | Modules and lessons each have independent IDs; moving a lesson to another module only changes that module's `lessonOrder` — no file movement; validate checks lesson IDs are globally unique | ✅ |
| Model reads | Editing a lesson's content only requires reading that file; adjusting course structure only reads manifest + module JSON | ✅ |


**Claude Code Prompt:**
```
Implement a course / lesson page where course content can be continuously maintained.

Requirements:
1. Each lesson is an independent mdx file under lessons/, with frontmatter containing id, title, module, status, duration, and quizRef (optional)
2. Each module is an independent json file under modules/, containing id, title, and a lessonOrder array
3. Quizzes are independent json files under quizzes/, linked via the quizRef in lesson frontmatter
4. manifest.json manages the moduleOrder array
5. Lessons with status=draft are not shown to students, but files are kept
6. CoursePage.tsx renders modules in moduleOrder order, and renders lessons in lessonOrder order
7. Provide moveLesson(id, moduleId, afterId), hideLesson(id), validateCourse()
8. validateCourse checks: lesson ids globally unique, lesson ids referenced by modules exist, files referenced by quizRef exist
9. When done, explain: if a teacher wants to edit the "Prompt Basics" lesson content, which file to change
```

---

## 24. Comparison / Competitive Matrix `config-driven`

**Best for:** Competitor feature comparisons, solution selection pages, SaaS vs. competitor tables, product differentiation showcases

**Most likely future edits:** Add a competitor, edit a feature row, reorder groups, hide a sensitive row, edit cell notes, generate versions for different audiences

**File structure:**
```
comparison/
├── manifest.json
├── competitors.json          # competitor definitions
├── feature-groups/
│   ├── collaboration.json
│   ├── security.json
│   └── pricing.json
├── notes/
│   └── security-sso.md      # long notes, referenced by row id
└── ComparisonPage.tsx
```

**Manifest example:**
```json
{
  "groupOrder": ["collaboration", "security", "pricing"],
  "visibleCompetitors": ["us", "competitor-a", "competitor-b"]
}

// competitors.json:
[
  { "id": "us",           "name": "Us",           "status": "visible", "highlighted": true },
  { "id": "competitor-a", "name": "Competitor A", "status": "visible", "highlighted": false },
  { "id": "competitor-b", "name": "Competitor B (legacy)", "status": "hidden", "highlighted": false }
]

// feature-groups/security.json (excerpt):
{
  "id": "security",
  "title": "Security",
  "rows": [
    {
      "id": "sso",
      "label": "Single Sign-On (SSO)",
      "status": "visible",
      "noteRef": "security-sso",
      "values": { "us": "✓", "competitor-a": "Enterprise only", "competitor-b": "✗" }
    }
  ]
}
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Product IDs like `"our-product"`, `"competitor-a"` and feature IDs like `"ai-editing"`, `"collaboration"` are semantic; the matrix structure is clear | ✅ |
| Algorithm edits | `productOrder` and `featureOrder` control column and row ordering independently; adding a new product column only requires creating a file + updating the manifest | ✅ |
| Model reads | Updating a product's data only requires reading that product JSON; adjusting feature row order only reads the manifest's `featureOrder` | ✅ |


**Claude Code Prompt:**
```
Implement a competitive comparison page where competitors and feature rows can be independently managed.

Requirements:
1. competitors.json manages all competitors (id, name, status, highlighted); highlighted marks our product for visual emphasis
2. Each feature group is an independent json file under feature-groups/, containing id, title, and a rows array
3. Each row contains id, label, status, noteRef (optional), and a values object (key is competitor id)
4. Long notes go in independent markdown files under notes/, referenced by rows via noteRef
5. manifest.json manages groupOrder and visibleCompetitors array
6. Hidden competitors and rows are not rendered, but files are kept
7. ComparisonPage.tsx only renders columns for competitors in visibleCompetitors
8. Provide validateComparison(): competitor keys in row values all exist in competitors.json, files referenced by noteRef exist, ids unique
9. When done, explain: to hide the "Competitor B (legacy)" column, which file and which field to change
```

---

## 25. FAQ Page / Section `config-driven`

**Best for:** Standalone FAQ pages, FAQ sections embedded in landing pages, common questions organized by topic

**Most likely future edits:** Add a question, reorder questions, organize by topic, hide outdated questions, batch-edit copy for a topic

**File structure:**
```
faq/
├── manifest.json
├── topics/
│   ├── billing.json
│   ├── account.json
│   └── security.json
└── FAQSection.tsx
```

**Manifest example:**
```json
{ "topicOrder": ["billing", "account", "security"] }

// topics/billing.json:
{
  "id": "billing",
  "title": "Billing & Subscriptions",
  "items": [
    {
      "id": "change-plan",
      "question": "Can I switch plans at any time?",
      "answer": "Yes, you can upgrade or downgrade your plan at any time from your account settings...",
      "status": "visible"
    },
    {
      "id": "refund-policy",
      "question": "What is the refund policy?",
      "answer": "You can request a full refund within 14 days of purchase...",
      "status": "visible"
    }
  ]
}
```

**3-Dimension Evaluation:**

| Dimension | Design choice | Score |
|-----------|--------------|-------|
| Human edits | Topic IDs like `"billing"`, `"security"` and item IDs like `"refund-policy"`, `"how-to-cancel"` are semantic; open the relevant topic file to edit directly | ✅ |
| Algorithm edits | `topicOrder` controls topic ordering; each topic has its own `itemOrder`; the two-level structure is independently managed; validate checks item IDs are globally unique across all topics | ✅ |
| Model reads | Editing an answer only requires reading that topic file; hiding a question only changes that item's `status` in the topic JSON | ✅ |


**Claude Code Prompt:**
```
Implement an FAQ section where questions are organized by topic, making them easy to maintain independently.

Requirements:
1. Each topic is an independent json file under topics/, containing id, title, and an items array
2. Each item contains id, question, answer, and status fields
3. manifest.json manages the topicOrder array
4. Each item has a stable string id (e.g. "change-plan"); do not use array index
5. Items with status=hidden are not rendered, but are kept in the json file (for questions that are outdated but should not be deleted)
6. FAQSection.tsx reads topic files and renders them with expand/collapse animation
7. Provide moveFAQItem(topicId, itemId, afterItemId), hideFAQItem(topicId, itemId), validateFAQ()
8. validateFAQ checks: all item ids are globally unique (across all topics), status values are valid
9. When done, explain: to hide an outdated refund question under the "Billing" topic, which file and which field to change
```

---

## Refactoring an Existing Project Prompt

If you have an existing project and want to migrate it to an agent-editable structure, use the following prompt:

```
Please do not add any new features. Please refactor the current page into a file structure that is easy for agents and humans to continuously edit.

Steps:
1. Identify all independently editable sections / items / steps / widgets in the page
2. Assign a stable string id to each object (use semantic names like "hero", "faq" — not "item-1")
3. Extract long copy to md/mdx files (headlines, subheadlines, body content)
4. Extract structured config to json files (prices, feature lists, options, etc.)
5. Create manifest.json to manage order, status, and file references
6. Modify rendering components to read from manifest and render; remove all hardcoded content
7. Add a validate function that checks all files referenced in the manifest exist and ids have no duplicates
8. Keep the UI visuals as unchanged as possible (this is a refactor, not a redesign)
9. Finally, tell me: for each type of future change, which file should be edited (use a short "editing guide" table)
```
