# Week 4 · Day 5: Data Modeling for Beginners

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What a **data model** is: a planning sketch of the information a product needs (not code and not a specific database schema)
- The core ideas: **entity**, **record**, **attribute/field**, **identifier/ID**, and **relationship**
- How a **one-to-many** relationship works and how a **foreign-key reference** points from one record to another (only as needed)
- How to sketch simple tables with columns, sample rows, and IDs so you can see how information connects
- A repeatable process for modeling data before you touch code or choose a database
- A safety/privacy check: collect only what the product needs, use fictional placeholders, and never include passwords, API keys, or real personal data

---

## 1. The big idea: sketch the information before building it

When you start planning an app, it is tempting to jump straight into screens, code, or picking a database. But every useful product is built around information: who is using it, what they create, what actions happen, and how those things connect.

A **data model** is a planning sketch of the information a product needs. It helps you answer questions like:
- What are the main "things" in this app?
- What details does each thing need?
- How do those things relate to each other?

A data model is **not** code. It is **not** a database you have installed. It is **not** tied to SQL, spreadsheets, or any specific tool. It is a clear thinking tool you can draw on paper or write in a plain document before any technical implementation.

**Defined before use:** A **database** is software that stores and retrieves data. A **database schema** is a technical structure defined inside a chosen database. Today you are making a beginner-friendly sketch, not designing a final schema.

---

## 2. The building blocks: entities, records, fields, IDs, and relationships

These words are easier if you connect them to a familiar example: a list on paper.

| Term | Beginner-friendly meaning | Simple way to picture it |
|---|---|---|
| **Entity** | A main type of thing your product needs to keep track of | A kind/category, like "Owner" or "Pet" |
| **Record** | One specific example of an entity | One row in a table: one owner, one pet |
| **Attribute/field** | One piece of information stored about an entity | A column in a table: name, email, species |
| **Identifier/ID** | A value that uniquely identifies one record | A label like `owner_1` or `pet_3` |
| **Relationship** | How records of different entities connect | "This pet belongs to that owner" |

**Important distinction:**
- An **entity** is the *type of thing* (for example, `Pet`).
- A **field** is a *detail about that thing* (for example, `pet_name`).
- A **record** is *one actual row/example* (for example, the row for Mochi).

Do not mix these up. "Pet" is not a field. "Mochi" is not an entity. "Mochi's row" is a record.

**Defined before use:** A **table sketch** is a simple way to show an entity as columns (fields) and rows (records). It is a planning format, not a requirement to use spreadsheet software.

---

## 3. A worked example: Neighborhood Pet Sitting Notes

Imagine a small fictional app that helps a pet sitter keep notes for neighborhood clients. The product goal is simple: remember each owner and the pets the sitter cares for.

### Step A: Identify the main things (entities)

Ask: "What are the important nouns/things in this app?"
- **Owner**: a person who hires the pet sitter
- **Pet**: an animal the sitter looks after

`Owner name` is not its own entity; it is a detail (field) about an owner. `Morning feeding note` might become a field later, but for this beginner sketch we keep only the information needed for the goal.

### Step B: Decide what information each entity needs (fields)

For **Owner**, useful fields might be:
- `owner_id` (unique ID)
- `full_name`
- `phone_number` (fictional placeholder)

For **Pet**, useful fields might be:
- `pet_id` (unique ID)
- `owner_id` (which owner this pet belongs to)
- `pet_name`
- `species`
- `care_note`

Notice what is *not* included: passwords, payment details, government IDs, home addresses, medical records, or real personal data. We collect only what is needed for this simple goal.

### Step C: Give each record a unique ID

An **identifier/ID** makes each record easy to refer to without confusion. Two owners could share a name, but `owner_1` and `owner_2` are different records.

### Step D: Connect records with a relationship

One owner can have many pets, but each pet in this simple app belongs to one owner. That is a **one-to-many relationship**:
- one **Owner** record → many **Pet** records

To show this connection, the `Pet` table includes an `owner_id` field. When that field stores the ID of an owner record, it acts as a **foreign-key reference**: a field in one record that refers to the ID of a related record in another entity.

A **foreign-key reference** is not "magic database code" in this lesson. Here it simply means: "this value points to a specific record somewhere else."

### Step E: Sketch the tables with sample rows

#### Entity/table sketch: `Owner`

| owner_id (ID) | full_name | phone_number |
|---|---|---|
| owner_1 | Alex Rivera | 555-0101 |
| owner_2 | Sam Lee | 555-0102 |

- Entity: `Owner`
- Fields/columns: `owner_id`, `full_name`, `phone_number`
- Records/rows: the Alex row and the Sam row

#### Entity/table sketch: `Pet`

| pet_id (ID) | owner_id (foreign-key reference) | pet_name | species | care_note |
|---|---|---|---|---|
| pet_1 | owner_1 | Mochi | Cat | Feed after 7:00 AM |
| pet_2 | owner_1 | Pepper | Dog | Short walk before lunch |
| pet_3 | owner_2 | Nori | Rabbit | Fresh water twice daily |

- Entity: `Pet`
- Fields/columns: `pet_id`, `owner_id`, `pet_name`, `species`, `care_note`
- Records/rows: Mochi, Pepper, and Nori

### Check that the relationship is consistent

- `pet_1` and `pet_2` both have `owner_id = owner_1`, which matches Alex Rivera. That shows one owner with many pets.
- `pet_3` has `owner_id = owner_2`, which matches Sam Lee.
- Every `owner_id` in the `Pet` table refers to an existing `owner_id` in the `Owner` table.

You can understand this whole model without writing SQL and without choosing a database. The sketch is the thinking.

---

## 4. A simple repeatable process (use this before touching code)

When you need to model data for a new feature or app, use this process:

1. **Identify the important nouns/things (entities).**
   Look at your product goal and user needs: what things must the app remember?
2. **Decide what information each entity needs (fields).**
   For each entity, list only the details required to support the goal.
3. **Identify unique IDs.**
   Choose a clear identifier for each record so rows can be referenced reliably.
4. **Connect records.**
   Ask how entities relate. If one record relates to another, add a reference field (such as `owner_id` in `Pet`) when needed.
5. **Review whether each field is necessary.**
   Remove nice-to-have or sensitive fields that the product does not truly need.

This is a planning loop. You can revise the sketch as your understanding improves, before implementation makes changes expensive.

---

## 5. Safety and privacy check: model only what you need

Good data modeling is not only about organization; it is also about care.

- **Collect only information needed for the product goal.** If a field does not help the app do its job, leave it out.
- **Use fictional placeholders in exercises and examples.** Use names like "Alex Rivera," phone numbers like `555-0101`, and invented notes.
- **Never include passwords, API keys, or real personal data in your exercise.** Do not add real addresses, real phone numbers, real emails, government IDs, payment details, tokens, or secrets to a data-model sketch.
- **Be cautious with sensitive categories.** If information feels private or risky, pause and ask whether the product truly needs it.

A smaller, safer model is often a better model.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Data model** | A planning sketch of the information a product needs; not code and not a specific database schema |
| **Entity** | A main type of thing the product tracks (for example, Owner, Pet) |
| **Record** | One specific example/row of an entity |
| **Attribute/field** | One piece of information stored about an entity (a column/detail) |
| **Identifier/ID** | A value that uniquely identifies one record |
| **Relationship** | How records of different entities connect |
| **One-to-many relationship** | A relationship where one record of an entity can relate to many records of another entity |
| **Foreign-key reference** | A field in one record that stores the ID of a related record in another entity |
| **Table sketch** | A planning view of an entity using columns (fields) and rows (sample records) |

---

## Practice (≈35 min): sketch a data model before touching code

**Goal:** Create a small, no-code data model for a fictional product using entities, fields, IDs, and at least one relationship.

### Safety rules
- Use **fictional placeholder data only** (invented names, `555-0100` style numbers, example notes).
- **Do not** include passwords, API keys, tokens, payment details, government IDs, or real personal data.
- Include only fields needed for the product goal.

### Step 1: Pick a fictional product and goal (5 min)
Choose one simple idea (or invent your own):
- **Library Hold Tracker:** track members and the books they place on hold
- **Tutoring Appointments:** track students and their tutoring sessions
- **Community Garden Plots:** track gardeners and their assigned plots

Write one sentence: "This product needs to remember ___ so that ___."

**Completion check:** you have a clear product goal and it does not require sensitive personal data.

### Step 2: Identify entities and fields (10 min)
1. List **2 entities** (main things). Keep them as types of things, not details.
2. For each entity, list **3–5 fields** that are necessary for the goal.
3. Give each entity an ID field (for example, `member_id`, `session_id`).

**Completion check:** you can point to each entity, each field, and each ID, and explain why each field is needed.

### Step 3: Sketch tables with IDs and sample rows (10 min)
Create a table sketch for each entity:
- Write column names (fields), including ID fields
- Add **2–3 sample records** (rows) with fictional placeholders
- Make sure IDs are unique within each table

**Completion check:** each table clearly shows columns vs rows, and every record has a unique ID.

### Step 4: Connect the records (5 min)
1. Identify one **one-to-many relationship** between your entities.
2. Add a **foreign-key reference** field to the "many" side if needed (for example, a `member_id` inside a holds table).
3. Verify that every reference value matches an existing ID in the related table.

**Completion check:** your sketch shows at least one consistent relationship that can be traced by matching IDs.

### Step 5: Review and trim (5 min)
Ask of every field: "Is this necessary for the product goal?"
- Remove any field that is extra, vague, or sensitive.
- Confirm you did not include passwords, API keys, or real personal data.

**Completion check:** your final model is minimal, consistent, and safe for a learning exercise.

### Use the Data Modeler

1. Open **Data Modeler** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of draft data models.
2. Decide which nouns need their own table, then find the draft tables with a missing ID, a link on the wrong side or a list in one field.

### Final checklist
- [ ] I wrote the data model as a planning sketch (no code, no database choice)
- [ ] I identified entities, fields, and records and kept them distinct
- [ ] I included unique IDs and sample rows in each table sketch
- [ ] I showed at least one one-to-many relationship with a consistent foreign-key reference
- [ ] I removed unnecessary/sensitive fields and used only fictional placeholders

---

## Quiz (answers at the bottom)

1. What is a **data model** in this lesson, and what is it *not*?
2. What is the difference between an **entity**, a **field/attribute**, and a **record**?
3. Why does each record need an **identifier/ID**?
4. In the pet-sitting example, what makes the relationship between Owner and Pet **one-to-many**?
5. What is a **foreign-key reference** in beginner-friendly terms?
6. Before touching code, what are the five steps of the repeatable data-modeling process from this lesson?
7. Name two things you should **not** include in a beginner data-model exercise and explain why.

<details>
<summary>Answers</summary>

1. A **data model** is a planning sketch of the information a product needs. It is **not** code and **not** a specific database schema.
2. An **entity** is a main type of thing the product tracks. A **field/attribute** is one piece of information about that entity. A **record** is one specific example/row of that entity.
3. An **identifier/ID** uniquely identifies each record so you can tell records apart and connect related records reliably, even if other details are similar.
4. It is **one-to-many** because one Owner record can be connected to many Pet records (for example, Alex owns Mochi and Pepper), while each pet in the example belongs to one owner.
5. A **foreign-key reference** is a field in one record that stores the ID of a related record in another entity (for example, `Pet.owner_id` stores an `Owner.owner_id`).
6. (1) Identify important nouns/things (entities), (2) decide what information each needs (fields), (3) identify unique IDs, (4) connect records, and (5) review whether each field is necessary.
7. Examples: **passwords, API keys, tokens, real phone numbers, real addresses, or other real personal data**. They are sensitive or unnecessary for a learning sketch and should not be exposed; use only fictional placeholders and needed fields.
</details>

---

## Your notes template

```text
Today I learned:
-
The one idea I want to remember:
-
Fictional product and goal I sketched:
-
Entities, key fields, and IDs:
-
Relationship(s) I modeled (including foreign-key reference):
-
Fields I removed to keep the model minimal/safe:
-
Something I'm still unsure about:
-
```

**Tomorrow:** Architecture one-pager — sketching the main parts of your app, how they talk to each other, and where data lives.
