# Week 8 · Day 1: Databases for Beginners — Tables, Queries, Relationships, Migrations, and Seed Data

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What **data** a product stores, what a **database** does, and how **tables**, **rows**, **columns**, and **records** organize information
- How to ask a database for information with a **query** in plain, planning-level terms (without needing a live database)
- How **relationships** connect tables to match real product needs, including **primary keys**, **foreign keys**, and common relationship types
- What **migrations** and **seed data** are, and how migrations keep **schema** changes reviewable and recoverable
- How to plan a small schema on paper: choose what to store, connect it to product features, and reason about changes safely
- The safety rules for working with AI and data: never let an AI casually alter a schema, inspect every proposed migration, back up important data, and use safe sample/seed data rather than production data

---

## 1. Why databases matter in a product

A **database** is an organized place to store information so a program can save it, find it, update it, and use it again later. If your app only remembers things while the page is open, the information disappears when you refresh or close it. A database gives the product durable memory.

In Week 3 you learned that the **database** layer stores and retrieves data while the frontend shows it and the backend decides how requests are handled. Today we focus on the planning question: **what data belongs in the database, and how should it be shaped so the product works reliably?**

You do **not** need to install database software, connect to a real database, or write production code today. The goal is planning-level understanding: you should be able to look at a product need and reason clearly about tables, relationships, queries, migrations, and safe sample data.

> **Key idea:** Good database planning starts with the product, not with tools. Ask "What does the app need to remember, find, and change?" before you think about any specific database product.

---

## 2. A coherent example: the **ToolSwap** app

To keep things concrete, we will use one fictional app throughout this lesson: **ToolSwap**, a neighborhood tool-lending app.

**Product needs (plain language):**
- People can create a member profile with a display name.
- Members can list tools they are willing to lend (for example, a drill or ladder), with a short description and condition.
- A member can borrow a tool for a period of time, and the app must remember who borrowed what and when.
- Staff need to find overdue loans and see which tools are currently available.

These needs tell us what data must be stored and how pieces of data relate. We will use **safe sample/seed data only** (invented names, example tools, fake dates) so no real people, addresses, phone numbers, payments, or private records appear in our planning.

---

## 3. Tables, rows, columns, and what data is stored

A common way to organize data in a **relational database** is in **tables**.

- A **table** is a collection of information about one kind of thing (such as members, tools, or loans).
- A **column** is one named field in that table (such as `display_name` or `due_date`). Columns define what kind of fact is stored.
- A **row** (also called a **record**) is one entry in the table — one member, one tool, or one loan.

You can think of a table as a carefully labeled spreadsheet, but with stricter rules: each column has a purpose, and the database can enforce structure.

### Example: planning ToolSwap tables

| Table | What it stores (product need) | Example columns (planned) |
|---|---|---|
| **members** | Who is using the app | `member_id`, `display_name`, `joined_on` |
| **tools** | Items available to lend and their owner | `tool_id`, `owner_member_id`, `tool_name`, `condition`, `status` |
| **loans** | Which member borrowed which tool and when | `loan_id`, `tool_id`, `borrower_member_id`, `borrowed_on`, `due_on`, `returned_on` |

**Safe sample/seed rows (examples only, not real data):**

**members**

| member_id | display_name | joined_on |
|---|---|---|
| 1 | Alex Example | 2026-09-01 |
| 2 | Sam Sample | 2026-09-03 |

**tools**

| tool_id | owner_member_id | tool_name | condition | status |
|---|---|---|---|---|
| 101 | 1 | Cordless drill | good | available |
| 102 | 2 | Step ladder | fair | loaned |

**loans**

| loan_id | tool_id | borrower_member_id | borrowed_on | due_on | returned_on |
|---|---|---|---|---|---|
| 5001 | 102 | 1 | 2026-09-10 | 2026-09-17 | *(empty / not returned yet)* |

Notice what we chose **not** to store in this beginner plan: no home addresses, no phone numbers, no payment details, no government IDs, and no real personal data. A good plan stores only what the product truly needs and treats sensitive data with extra care.

---

## 4. Relationships: connecting tables to product needs

Real product questions usually involve more than one table. "Who borrowed the step ladder?" connects **loans**, **tools**, and **members**. A **relationship** describes how rows in different tables are connected.

### Keys that make relationships work

- A **primary key** is a column (or set of columns) that uniquely identifies each row in a table. In our plan, `member_id` uniquely identifies a member, `tool_id` uniquely identifies a tool, and `loan_id` uniquely identifies a loan.
- A **foreign key** is a column in one table that refers to the primary key of another table. It creates the link: `tools.owner_member_id` refers to `members.member_id`, and `loans.tool_id` refers to `tools.tool_id`.

### Common relationship types (planning view)

| Relationship | Meaning | ToolSwap example | Product need it supports |
|---|---|---|---|
| **One-to-many** | One row in table A can relate to many rows in table B | One member can own many tools (`members` → `tools`) | "Show all tools Alex listed" |
| **One-to-many** | One row in A relates to many in B | One tool can appear in many loan records over time (`tools` → `loans`) | "Show the loan history for this drill" |
| **Many-to-one** (same link, other direction) | Many loan rows point to one borrower member | Many loans can have the same borrower (`members` → `loans` via `borrower_member_id`) | "Show all items Sam borrowed" |

Some products need **many-to-many** relationships (for example, students and classes). Those are often modeled with a linking table. ToolSwap's core needs fit well with one-to-many links, which keeps the plan easier to reason about.

**Planning check:** every relationship should exist for a reason. If you cannot name the product question or feature a relationship supports, it may not belong in the schema.

---

## 5. Queries: asking questions of your data

A **query** is a request for information from a database (or an instruction to change data, depending on context). You do not need to memorize a query language today; the important skill is to translate a product question into a clear data question.

### From product need to query intent

| Product need | Plain-language query intent | Tables involved |
|---|---|---|
| "Which tools are available right now?" | Find tool rows where `status` is `available` | `tools` |
| "Who borrowed the step ladder?" | Find the loan for that tool where `returned_on` is empty, then find the member with that `borrower_member_id` | `loans`, `tools`, `members` |
| "Which loans are overdue?" | Find loans where `returned_on` is empty and `due_on` is before today | `loans` (and often `members`/`tools` to show names) |
| "What did Alex lend out?" | Find tools owned by Alex's `member_id` and check their loan/status | `members`, `tools`, `loans` |

When you plan tables and relationships well, these questions become straightforward. When data is scattered, duplicated, or missing clear links, even simple questions become error-prone.

> **Planning habit:** for each important feature, write one sentence: "To do X, the app must store Y and be able to find Z." That sentence is the bridge between product needs and schema design.

---

## 6. Schema, migrations, and keeping changes reviewable and recoverable

A **schema** is the planned structure of the database: which tables exist, which columns they have, what types of values belong there, and how tables relate.

Over time, product needs change. Maybe ToolSwap needs a `category` for tools, or a `notes` field on loans. Changing the schema is normal — but it must be done carefully.

### What is a migration?

A **migration** is a recorded, step-by-step change to the database schema (and sometimes related data adjustments), written so the change can be applied in a controlled way. Good migrations make schema evolution:

- **Reviewable:** someone can read the proposed change before it runs and understand exactly what will be added, removed, or altered.
- **Recoverable:** the team can plan how to reverse or repair the change if something goes wrong (for example, by keeping backups and, when appropriate, a rollback plan).
- **Traceable:** history shows what changed, when, and why.

### Inspecting a proposed migration (planning-level)

Before any migration is applied, you should be able to answer:

1. **What changes?** (new table, new column, renamed column, removed field, new relationship/index, etc.)
2. **Why does the product need it?** (which feature or fix requires this?)
3. **What existing data is affected?** (could values be lost, truncated, or made invalid?)
4. **Is it reversible or recoverable?** (backup taken? rollback/repair plan understood?)
5. **Was it tested on safe sample data first?** (never experiment first on important real data)

### Why "small, reviewed changes" matter

A casual schema change can break features, corrupt assumptions, or lose information. Treat schema changes like structural work on a building: measure, review, and protect what matters before you modify it.

---

## 7. Seed data: safe practice data, not production data

**Seed data** is sample data added intentionally so developers and learners can try features, run tests, or demonstrate behavior in a predictable way.

Good seed data is:
- **Fake and safe:** invented names, placeholder labels, example dates, and disposable values (like `Alex Example`, `Cordless drill`, `2026-09-10`).
- **Representative:** it covers the cases you need to reason about (an available tool, a loaned tool, an overdue loan).
- **Non-sensitive:** it contains no real customer data, no real credentials, no private messages, and no production records.

**Never use production data as casual seed/practice data.** Real user data may include personal, financial, or confidential information and must not be copied into unsafe places, shared in chats, or used for experiments without proper controls. When you practice, use a disposable environment and safe sample data only.

---

## 8. Working with AI on schema changes: safety rules

AI tools can help you *think* about data models, but they can also produce confident, incorrect, or risky changes. Follow these rules:

1. **Never let an AI casually alter a schema.** Do not apply schema-changing suggestions automatically, and do not treat generated SQL/migration code as safe by default.
2. **Inspect every proposed migration.** Read it line by line (or field by field). Confirm it matches the intended product need and does not drop or rewrite data unexpectedly.
3. **Back up important data before risky changes.** A migration plan without a recovery mindset is incomplete. Backups are what make recovery possible when mistakes happen.
4. **Use safe sample/seed data for experiments.** Test ideas on invented data in a disposable context, not on production systems or real user records.
5. **Protect privacy and secrets.** Do not paste real credentials, private database URLs, tokens, personal data, or production data into AI chats or untrusted tools. If you need help, redact details and reproduce the question with placeholders.
6. **Stay at planning level unless you are in a controlled, reviewed environment.** Understanding the schema and change plan comes before running changes.

These boundaries protect users, protect the product, and protect you from turning a small suggestion into a serious incident.

---

## 9. Worked example: planning a schema change for ToolSwap

**Product request:** "Add a way to record a tool's category (like Gardening, Power Tools, or Ladders) so members can browse by category."

### Step 1 — Connect to the product need
The app must **store** a category for each tool and let users **find** tools by category. This is a real feature need, so a schema change may be justified.

### Step 2 — Plan the data change
- **Option A:** add a `category` column to the `tools` table (simple for a beginner plan).
- **Option B:** create a separate `categories` table and relate tools to it (useful if categories become managed entities).

For this beginner request, Option A is enough: add `tools.category` as a text value.

### Step 3 — Draft migration intent (reviewable)
- **Change:** add column `category` to table `tools`.
- **Existing data:** existing tool rows need a sensible default or a follow-up update (for example, set to `"Uncategorized"` initially) so data remains valid.
- **Risk check:** adding a nullable/defaulted column is usually lower risk than deleting or renaming columns, but it still must be reviewed.
- **Recovery mindset:** back up important data first; be able to restore if the change behaves badly.

### Step 4 — Plan safe seed data update
Add category values only to **safe sample rows**, for example:
- Cordless drill → `Power Tools`
- Step ladder → `Ladders`

### Step 5 — Verify the product question
Can we now answer "Show all Power Tools"? Yes — a query can filter `tools` where `category` is `Power Tools`. The schema change maps directly to the feature.

This is planning-level schema reasoning: define the need, propose the smallest sensible structure, inspect impact, and protect data.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Database** | An organized system for storing, finding, and managing data so an app can use it over time |
| **Data** | The facts a product stores and works with (such as members, tools, dates, and statuses) |
| **Table** | A structured collection of rows and columns representing one kind of thing |
| **Row / record** | One entry in a table (one member, one tool, one loan) |
| **Column / field** | A named piece of information stored for every row in a table |
| **Schema** | The planned structure of the database: tables, columns, types, and relationships |
| **Primary key** | A value that uniquely identifies each row in a table |
| **Foreign key** | A column that refers to a primary key in another table to create a relationship |
| **Relationship** | A defined connection between tables that supports a product need |
| **Query** | A request to find or work with specific data based on criteria |
| **Migration** | A recorded, reviewable change to the database schema (and sometimes related data handling) |
| **Seed data** | Intentional sample data used for development, testing, or learning — kept fake and safe |
| **Backup** | A separate copy of important data kept so it can be restored if something goes wrong |

---

## Practice / Exercise (≈35 min): paper/local schema planning (no live database)

**Goal:** Practice planning-level schema reasoning for a coherent fictional app using safe sample data only. You will **not** connect to a live database, run migrations, change real schemas, install tools, or use credentials.

### Safety rules for this exercise
- Work on **paper or in a local text/notes file** you create yourself.
- Use **safe sample/seed data only** (invented names, example items, fake dates). No real people, no production data.
- **Do not** paste secrets, private database URLs, tokens, passwords, or personal data into notes or AI chats.
- **Do not** run schema changes against any real system. Treat any AI-suggested migration as a proposal to inspect, not an action to execute.
- Assume important data would need a **backup** before any real schema change.

### Step 1: Choose the product needs (5 min)
Use **ToolSwap** (or a small fictional app of your own with similar lending/tracking needs). Write 3 product needs, for example:
1. Show which tools are available.
2. Record who borrowed a tool and when it is due.
3. Find overdue loans.

**Completion check:** each need states what the user/staff must be able to see or do.

### Step 2: Plan tables and columns (10 min)
Create a simple schema plan with at least 3 tables. For each table list:
- table name
- what data it stores and **why** (product need)
- 3–5 columns
- which column is the **primary key**

Use the notes/schema-and-migration template below if helpful.

**Completion check:** every table maps to a clear product need and has a primary key.

### Step 3: Map relationships and one query intent (8 min)
1. Draw or write two relationships using foreign keys (for example, `tools.owner_member_id → members.member_id`).
2. For each relationship, name the product question it supports.
3. Write one plain-language **query** intent, such as: "Find loans where `returned_on` is empty and `due_on` is before today to list overdue loans."

**Completion check:** relationships are tied to features, and your query intent names the tables/fields involved.

### Step 4: Plan a safe schema change and migration review (7 min)
Propose one small change (example: add `tools.category`). Fill in:
- **Proposed migration:** what changes?
- **Product reason:** why is it needed?
- **Data impact:** what happens to existing rows?
- **Safety checks:** inspected proposal, backup important data first, tested on safe sample/seed data only, no AI-applied casual change.

**Completion check:** your plan explains impact and includes review/recovery thinking.

### Step 5: Add safe seed data (5 min)
Write 2–3 **seed rows** per table using invented, non-sensitive values. Include one case that helps answer your query (for example, an overdue loan with `returned_on` empty and a past `due_on`).

**Completion check:** seed data is fake, minimal, and useful for reasoning about the feature/query.

### Use the Schema and Migration Lab

1. Open **Schema and Migration Lab** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of proposed migrations.
2. Judge each line by what happens to the rows that already exist, check the seed data, then decide: apply it, send it back or reject it.

### Final checklist
- [ ] I identified what **data** the product stores and why
- [ ] I planned **tables, columns, primary keys**, and **relationships** mapped to product needs
- [ ] I wrote at least one plain-language **query** intent
- [ ] I described a proposed **migration** with impact and safety checks
- [ ] I used **safe sample/seed data** only (no production or real personal data)
- [ ] I did **not** use a live database, credentials, code changes, or network access

---

## Quiz (answers at the bottom)

1. What is a **table**, and how do **rows** and **columns** relate to it?
2. In the ToolSwap example, why might `loans.borrower_member_id` be a **foreign key**, and what product question does that relationship help answer?
3. What is a **query** in planning terms? Give one example question ToolSwap might ask of its data.
4. What is a **migration**, and how do migrations help keep schema changes reviewable and recoverable?
5. What is **seed data**, and why should it be safe sample data rather than production data?
6. Why should you never let an AI casually alter a schema? Name two things you should do before applying a proposed schema change.
7. A teammate suggests testing a migration by copying real customer records into a chat and running the change directly on the live app. What is unsafe about this, and what should be done instead?

<details>
<summary>Answers</summary>

1. A **table** stores information about one kind of thing in a structured way. **Columns** define the fields/categories of information (like `display_name` or `due_on`), and each **row** (record) is one entry with values for those columns (one member, one loan, etc.).
2. `loans.borrower_member_id` refers to a specific member's `member_id`, so it links each loan to the member who borrowed the tool. It helps answer product questions like "Who borrowed this tool?" or "Which loans belong to Sam Sample?"
3. A **query** is a request to find or work with specific data based on criteria. Example: "Find all loans where `returned_on` is empty and `due_on` is before today" to identify overdue loans.
4. A **migration** is a recorded, step-by-step schema change. It makes changes **reviewable** because the exact proposed modification can be inspected before it runs, and **recoverable** because teams can plan around backups/rollback or repair steps if something goes wrong, with a traceable history of changes.
5. **Seed data** is intentional sample data used for development, testing, or learning. It should be safe/fake (invented, non-sensitive) because production data can contain personal or confidential information and must not be exposed or misused in experiments, chats, or disposable environments.
6. AI suggestions can be wrong, incomplete, or destructive, and applying them casually can break features or lose data. Before applying a change you should **inspect the proposed migration** carefully, **back up important data**, and test using **safe sample/seed data** in an appropriate environment (among other reviews).
7. Sharing real customer records can expose private/confidential data, and changing the live schema without review/backup is risky and can cause data loss or outages. Instead, use **redacted placeholders** if discussing the issue, inspect the proposed migration, take/verify **backups**, and test the change on **safe sample/seed data** in a controlled, non-production context before any approved production change.

</details>

---

## Notes / schema-and-migration template

Copy this into your notes and fill it in:

```text
Project/app (fictional): 
Product need (what must be stored/found/changed?):

## Data stored
- Table:
  - Purpose (product need):
  - Primary key:
  - Columns:
  - Safe seed rows (examples only):

## Relationships (how tables connect to product needs)
- Relationship:
  - From (table.column) -> To (table.column):
  - Product question it supports:

## Query intent (planning level)
- Question:
- Tables/fields involved:
- Expected result (in plain language):

## Proposed migration (schema change)
- What changes:
- Why the product needs it:
- Existing data impact:
- Rollback/recovery notes:

## Safety checks (required)
- [ ] I inspected the proposed migration (no casual/auto-applied AI schema change)
- [ ] Important data would be backed up before any real change
- [ ] I used or planned safe sample/seed data only (no production data)
- [ ] No secrets, private URLs, tokens, or personal data included

## Privacy and safety boundaries
- Data I must not store/share in practice:
- How I would redact or use placeholders:

Questions I'm still unsure about:
-
```

---

## Privacy and safety boundaries

- **Store the minimum:** plan to keep only the data a feature actually needs.
- **Use safe sample/seed data:** invented, non-sensitive examples only for learning and testing.
- **Never use production data casually:** real user records belong in controlled, protected environments, not in experiments or AI chats.
- **No secrets in prompts or notes:** do not share API keys, passwords, tokens, private database URLs, or credentials.
- **No sensitive personal data in practice:** avoid real names, addresses, phone numbers, payment details, health data, or private messages; use placeholders.
- **Review before change:** inspect proposed migrations and understand impact and recovery before any schema change is applied.

**Tomorrow:** Authentication — signing users in with a proven provider, why you should **never roll your own** authentication, and the basic safety choices around identity and sessions.
