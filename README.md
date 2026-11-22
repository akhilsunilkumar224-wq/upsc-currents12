# UPSC CSE Current Affairs & Syllabus Mapping Platform

A production-minded, student-friendly web application designed specifically for UPSC Civil Services Examination (CSE) aspirants. The platform transforms daily current affairs into a structured, syllabus-mapped study resource with high-yield Prelims takeaways, multidimensional Mains answer frameworks, conceptual static textbook pointers, and verified Previous Year Questions (PYQs).

---

## 🏛️ Core Principles & Study Architecture

Generic news websites overwhelm students with unfiltered, non-examinable trivia. This platform operates as an academic study dashboard built around four pillars:

1. **Daily Edition Window (Asia/Kolkata Canonical Reference)**:
   - Every daily edition strictly spans `00:00:00` inclusive to `00:00:00` exclusive the next day in Indian Standard Time (`Asia/Kolkata`, UTC+05:30).
   - Late-night UTC publications (e.g. 19:00 UTC) correctly map to the next morning's India-date edition.
   - On page load, the current date's India edition (`YYYY-MM-DD`) is automatically selected by default.

2. **Syllabus-Driven Relevance Filtering**:
   - Trivial crime reports, entertainment, celebrity gossip, and partisan political bickering are stripped.
   - Stories are mapped against the official UPSC CSE syllabus taxonomy (GS I, GS II, GS III, GS IV, and Essay) using exact syllabus phrases.

3. **9-Section Structured Study Template**:
   Every examinable story is broken down into 9 dedicated pedagogical sections:
   1. **Quick Brief**: Concise factual summary in original wording (What happened, Who/what is affected, Where & when, Why it is in the UPSC edition).
   2. **Why It Matters**: Underlying public policy issues, distinguishing verified factual reporting from editorial analysis and context.
   3. **Prelims Ready**: High-yield examinable static concepts, constitutional articles, statutory acts, and common exam traps/distinctions.
   4. **Mains Ready**: Multidimensional analysis (Constitutional, Federal, Socio-Economic, Environmental, Administrative), stakeholder impact, and a structured model answer framework (Introduction, Body points, Practical Way Forward, and Conclusion) with suggested word count and time guidance.
   5. **Essay Connection**: Broader philosophical and governance themes with balanced thesis statements and suggested dimensions (only when a genuine theme exists).
   6. **Static Syllabus & Reference Link**: Conceptual static references with explicit verification status badges (`Verified Reference` vs `Verification Needed`).
   7. **Previous Questions (PYQ Bank)**: Verified questions from UPSC CSE Prelims, Mains, and distinct State PSC examinations (UPPSC, BPSC, etc.) categorized by match strength (`Direct`, `Closely related`, `Background concept`).
   8. **Sources & Verification**: Transparent provenance tracking with links to primary official releases (PIB, Supreme Court, RBI, PRS) alongside corroborating news reporting. Includes a student "Report Issue" action.
   9. **Quick Revision Recap**: 4-box flashcard summary for high-speed review during exam weeks.

4. **Curated Demonstration & Live Mode Transparency**:
   - Out-of-the-box, the application provides pre-validated, syllabus-mapped demonstration editions.
   - When viewing sample demonstration data, a prominent banner clearly indicates its curated demonstration status.
   - Triggering "Refresh" queries configured live feeds idempotently without creating duplicate stories.

---

## 🛠️ Technology Stack

- **Full-Stack Framework**: Next.js 14 (App Router) + React 18 + TypeScript.
- **Embedded Database**: Node.js v24 native `node:sqlite` (`DatabaseSync`), offering zero-configuration, zero-dependency persistence in `./data/upsc_affairs.sqlite`.
- **Styling & UI**: Tailwind CSS styled for study ergonomics (warm off-white canvas `#fbfaf7`, deep navy typography `#0f1e36`, muted teal accents `#0f766e`, and soft amber cues).
- **Icons**: Lucide React.
- **Feed Processing**: `fast-xml-parser` with bounded timeouts, error isolation, and URL canonicalization.

---

## 🚀 Getting Started

### Prerequisites
- Node.js version 22 or 24 (Node 24 recommended, which includes built-in `node:sqlite`).
- npm version 10 or later.

### Installation

1. Clone or navigate to the repository directory:
   ```bash
   cd d:/UPSC.CURRENT
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure Environment Variables:
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Key variables:
   - `APP_TIMEZONE`: Default `Asia/Kolkata`.
   - `DATABASE_PATH`: Default `./data/upsc_affairs.sqlite`.
   - `ENABLED_SOURCE_ADAPTERS`: `pib,thehindu,indianexpress,prs,rbi`.

4. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

5. Or build and start for production:
   ```bash
   npm run build
   npm run start
   ```

---

## 📂 Project Structure

```
d:/UPSC.CURRENT/
├── data/                       # Embedded SQLite database storage
│   └── upsc_affairs.sqlite
├── src/
│   ├── app/
│   │   ├── api/                # API Route Handlers
│   │   │   ├── articles/       # GET articles with filters & pagination
│   │   │   │   └── [id]/       # GET single article, POST bookmark, POST report
│   │   │   ├── editions/       # GET available daily editions in IST
│   │   │   ├── ingest/         # POST on-demand ingestion run, GET last audit
│   │   │   ├── sources/        # GET configured source allowlist
│   │   │   └── syllabus/       # GET official UPSC syllabus codes
│   │   ├── globals.css         # Custom typography and study tokens
│   │   ├── layout.tsx          # Root layout with metadata
│   │   └── page.tsx            # Main dashboard page
│   ├── components/             # Reusable UI Components
│   │   ├── ArticleCard.tsx     # Clean article card with badges & actions
│   │   ├── ArticleDetailModal.tsx # Full 9-section structured study view
│   │   ├── FilterBar.tsx       # Subject pills, stage/paper filters, search
│   │   ├── Header.tsx          # IST clock, edition picker, refresh button
│   │   ├── QuickRevisionDeck.tsx # Flashcard study view for fast revision
│   │   ├── ReportIssueModal.tsx# Student issue & syllabus dispute reporting
│   │   ├── SourcesModal.tsx    # Source allowlist and ingestion audit log
│   │   └── StaleDataBanner.tsx # Status notice for past/empty/sample editions
│   └── lib/
│       ├── date-utils.ts       # Canonical Asia/Kolkata timezone calculations
│       ├── db.ts               # SQLite schema, queries, and audit persistence
│       ├── pyq-bank.ts         # Verified UPSC CSE & State PSC question bank
│       ├── seed-data.ts        # Pre-validated educational seed editions
│       ├── static-references.ts# Conceptual static study pointers
│       ├── syllabus-data.ts    # Official UPSC syllabus taxonomy & keyword index
│       ├── types.ts            # Domain TypeScript types and interfaces
│       └── ingestion/
│           ├── pipeline.ts     # Ingestion orchestration, deduplication & classification
│           └── adapters/       # Modular source adapters (PIB, RSS, PRS, etc.)
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── README.md
```

---

## 📡 Ingestion Pipeline & Freshness

- **Canonical URL Normalization**: Strips tracking parameters (`utm_*`, `fbclid`, session tokens) and enforces lowercase paths for exact deduplication.
- **Bounded Backoff & Isolation**: Each adapter runs under a strict 10-second timeout. If one source feed fails or times out, remaining sources continue without interruption.
- **Audit Record**: Every ingestion run records started/completed timestamps, HTTP latencies, per-source item counts, and any captured error messages into the `ingestion_runs` table.
- **Idempotency**: Running ingestion multiple times preserves existing bookmarks and updates existing records without creating duplicate stories.

---

## 🛡️ Content Policy & Fair Use Compliance

- **No Copyright Infringement**: Passages from copyrighted textbooks are never reproduced. Mappings point to conceptual topic themes and verified chapter guides as study orientation pointers.
- **Sourced Citations**: All factual assertions in summaries and Prelims notes cite traceable primary documents or reputable news reporting.
- **State PSC Demarcation**: Questions originating from State PSCs (e.g. UPPSC, BPSC) are explicitly marked by state and commission, and never conflated with UPSC CSE PYQs.
