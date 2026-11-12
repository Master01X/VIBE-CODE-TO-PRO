# Week 3 · Day 4: Data Basics — JSON, Arrays, Objects, and Databases

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today
- What **data** is in software and why clear structure matters
- What **JSON** is and how to read basic JSON syntax
- What an **array** is (an ordered list) and what an **object** is (named fields)
- What a **database** is and how **tables, rows, and columns** organize stored information
- How records **relate** to each other using **IDs** (identifiers)
- How the same simple habit-tracker example can be represented as JSON and as a tiny relational-table sketch
- How JSON and databases are related ways to represent or store data, but are **not** interchangeable formats

---

## 1. Why data needs structure

In Week 2, you traced how a web app's parts work together: the **frontend** shows information, the **backend** applies rules, and the **database** stores information so it can last. Today we focus on the information itself: **data**.

**Data** is information a program works with, such as a habit name, a date, or whether a habit was completed. When data has a clear structure, people and programs can read it, check it, and change it more safely.

For this lesson, we will use one small, safe example: a **habit tracker** with two habits and a few completion check-ins. All values are placeholders (for example, `demo-user` and sample dates). You will **not** install packages, create accounts, use live services, paste personal data or secrets, or run downloaded scripts.

---

## 2. JSON: a text format for structured data

**JSON** (JavaScript Object Notation) is a text format for representing structured data using a standard set of symbols. Programs often use JSON to store data in files or send data between parts of an app.

JSON is written as plain text, so you can read it in an editor. It has specific syntax rules:

- **Curly braces `{ }`** hold an **object** (named fields).
- **Square brackets `[ ]`** hold an **array** (an ordered list).
- **Field names** (also called keys) are written in double quotes, followed by a colon, like `"name":`.
- **Text values** (strings) are written in double quotes, like `"Drink water"`.
- **Numbers** are written without quotes, like `7`.
- **`true` / `false`** are boolean values (yes/no values) written without quotes.
- **Commas** separate items in arrays and fields in objects. There is **no comma** after the last item.

Before relying on more terms, here are two core building blocks JSON uses: **objects** and **arrays**.

---

## 3. Arrays and objects (defined before using them)

### Object: named fields

An **object** is a collection of named fields, where each field has a name (key) and a value. You can think of it as a labeled record: "this thing has these properties."

Example of a single habit as a JSON object:

```json
{
  "id": 1,
  "name": "Drink water",
  "goal_per_week": 7,
  "is_active": true
}
```

In this object:
- `id`, `name`, `goal_per_week`, and `is_active` are field names.
- `1`, `"Drink water"`, `7`, and `true` are values.

### Array: an ordered list

An **array** is an ordered list of items. "Ordered" means the items have positions (first, second, third, and so on), and that order is preserved.

Example of an array of habit names:

```json
[
  "Drink water",
  "Read 10 minutes"
]
```

Arrays often contain objects. For example, a list of habit records is an array where each item is an object.

---

## 4. The same habit data as JSON

Below is a small, valid JSON example representing a habit tracker for one placeholder user. It includes an array of habit objects and an array of check-in objects. Notice how IDs will help us connect related records later.

```json
{
  "user": {
    "id": 1,
    "display_name": "demo-user"
  },
  "habits": [
    {
      "id": 101,
      "user_id": 1,
      "name": "Drink water",
      "goal_per_week": 7,
      "is_active": true
    },
    {
      "id": 102,
      "user_id": 1,
      "name": "Read 10 minutes",
      "goal_per_week": 5,
      "is_active": true
    }
  ],
  "check_ins": [
    {
      "id": 1001,
      "habit_id": 101,
      "date": "2026-04-20",
      "completed": true
    },
    {
      "id": 1002,
      "habit_id": 101,
      "date": "2026-04-21",
      "completed": true
    },
    {
      "id": 1003,
      "habit_id": 102,
      "date": "2026-04-21",
      "completed": false
    }
  ]
}
```

How to read this:
- The whole document is one **object** with three fields: `user`, `habits`, and `check_ins`.
- `habits` is an **array** of objects (an ordered list of habit records).
- Each check-in object includes `habit_id`, which refers to the `id` of a habit. This is how the data shows a relationship: "this check-in belongs to that habit."

This JSON is a way to **represent** structured data as text. It is easy to read and share, but by itself a JSON file is just text unless a program loads and manages it.

---

## 5. Databases: organized, persistent storage

A **database** is organized, persistent storage for data. **Persistent** means the data is saved so it remains available later (for example, after you close and reopen an app), rather than disappearing when a program stops.

Databases are designed to store, find, update, and manage data reliably. Many applications use a database to keep records over time.

A very common way to organize data in a database is with **tables** (especially in relational databases). To understand tables, we need a few more terms:

- **Table:** a collection of records organized in a grid-like structure, usually representing one type of thing (such as users, habits, or check-ins).
- **Column:** a named field in a table that describes one kind of value every record in that table can have (such as `name` or `date`). Columns define the shape of the data.
- **Row:** one record in a table. A row contains values for the table's columns (one specific habit, or one specific check-in).

You can think of a table like a spreadsheet: columns are the headings, and each row is one entry.

---

## 6. The same habit data as tiny relational-table sketches

The same habit-tracker information can be stored in a database using related tables. Below is a **tiny relational-table sketch** (a simplified view) with placeholder data.

### `users` table

| id | display_name |
|---:|--------------|
| 1  | demo-user    |

### `habits` table

| id  | user_id | name             | goal_per_week | is_active |
|----:|--------:|------------------|--------------:|:---------:|
| 101 | 1       | Drink water      | 7             | true      |
| 102 | 1       | Read 10 minutes  | 5             | true      |

### `check_ins` table

| id   | habit_id | date       | completed |
|-----:|---------:|------------|:---------:|
| 1001 | 101      | 2026-04-20 | true      |
| 1002 | 101      | 2026-04-21 | true      |
| 1003 | 102      | 2026-04-21 | false     |

In this sketch:
- Each **table** holds one type of record.
- Each **column** names a kind of value (`id`, `name`, `date`, and so on).
- Each **row** is one record (one user, one habit, or one check-in).

The structure is different from the JSON example, but the information is the same.

---

## 7. How records relate via IDs

A **relationship** (in this context) is a connection between records that belong together. Databases and structured data often connect records using **IDs**.

An **ID** (identifier) is a value used to uniquely identify a specific record. IDs let you refer to one record from another record without copying all of its details.

In our habit-tracker example:

- The `users` row with `id = 1` identifies the placeholder user `demo-user`.
- In the `habits` table, `user_id = 1` means "this habit belongs to the user with id 1."
- In the `check_ins` table, `habit_id = 101` means "this check-in belongs to the habit with id 101 (Drink water)."

This is why IDs matter:
- They avoid repeating the full habit name in every check-in row.
- They make connections clear: you can tell exactly which habit a check-in refers to.
- They help keep data organized when many records are related.

In the JSON example, you saw the same idea with fields like `user_id` and `habit_id`. The representation looked different (nested JSON text vs tables), but the relationship-by-ID idea was the same.

---

## 8. JSON and databases: related, but not interchangeable

JSON and databases are related because both deal with structured data:

- **JSON** is a **format** for representing structured data as text (using objects, arrays, and values).
- A **database** is a **system/storage** for organizing and persistently storing data so it can be managed and retrieved over time.

They are **not interchangeable formats**. A database is not "a JSON file," and JSON is not "a database." In practice, they can work together: a program might read or send JSON, and it might store related records in database tables. But choosing how to represent and where to store data depends on the situation.

For now, the key skill is to recognize the structure: can you spot arrays, objects, fields, tables, rows, columns, and ID-based relationships?

---

## 9. Looking ahead: APIs (tomorrow)

**Tomorrow:** APIs — how programs request and exchange data. You will see how structured data (often represented in formats like JSON) can move between systems through requests and responses. We will focus on understanding the idea of an API and reading examples, not on making API calls, using API keys, or setting up accounts or live services.

---

## Key terms

| Term | Meaning |
|------|---------|
| **Data** | Information a program works with, such as names, dates, counts, or yes/no values |
| **JSON** (JavaScript Object Notation) | A text format for representing structured data using objects, arrays, and values with specific syntax |
| **Object** | A collection of named fields (key/value pairs), written in JSON with curly braces `{ }` |
| **Array** | An ordered list of items, written in JSON with square brackets `[ ]` |
| **Field** (key/property) | A named value inside an object or record (for example, `"name": "Drink water"`) |
| **Value** | The data stored in a field or list item (such as text, a number, `true`, or `false`) |
| **Database** | Organized, persistent storage for data so it can be saved, managed, and retrieved over time |
| **Table** | A database structure that organizes records of one type into rows and columns |
| **Column** | A named kind of value in a table (a heading/field definition for each row) |
| **Row** | One record in a table, containing values for that table's columns |
| **Record** | A single stored item of data (such as one habit or one check-in) |
| **ID** (identifier) | A value used to uniquely identify a specific record |
| **Relationship** | A connection between records, often represented by storing one record's ID in another record (such as `habit_id`) |
| **Persistent storage** | Storage that keeps data available after a program stops or a device/app is reopened |

---

## Practice / Exercise (≈35 min)

**Goal:** Practice reading and mapping structured data using a safe, local habit-tracker example.

### Safety rules
- Use **safe placeholder data only** (examples: `demo-user`, sample habit names, sample dates like `2026-04-20`).
- Do **not** paste personal data, passwords, tokens, API keys, or other secrets.
- Do **not** install packages, create accounts, use live services, or run downloaded scripts.
- You can complete this exercise on paper or in a local text file you create yourself.

### Part 1: Label the JSON structure (10 min)
Copy or view the JSON example from Section 4 and answer in your notes:

1. Circle or list the **objects** you can find (hint: look for `{ }`). Name at least three.
2. Circle or list the **arrays** you can find (hint: look for `[ ]`). Name both.
3. Pick one habit object and identify its **fields** and **values**.
4. Explain in one sentence why `habits` is described as an array and why each habit is described as an object.

**Completion check:**
- [ ] I identified at least three JSON objects and both arrays in the example.
- [ ] I named fields and values for one habit object.
- [ ] I explained the difference between an array (ordered list) and an object (named fields) using the example.

### Part 2: Map JSON to tables, rows, and columns (12 min)
Using the table sketches in Section 6:

1. For the `habits` table, list the **columns**.
2. For the `habits` table, identify how many **rows** (records) it has and what each row represents.
3. Match one JSON habit object to its corresponding table row. Write down which values appear in which columns.
4. Explain in one sentence what a **database** adds compared to just having the data written as text (hint: organized, persistent storage).

**Completion check:**
- [ ] I listed the columns of the `habits` table and counted its rows.
- [ ] I matched at least one JSON habit object to the correct table row.
- [ ] I described a database as organized, persistent storage in my own words.

### Part 3: Trace relationships with IDs (10 min)
Using the `habits` and `check_ins` tables/JSON:

1. Find the check-in with `id = 1003`. Which `habit_id` does it refer to?
2. Which habit name matches that `habit_id`? (Use the `habits` table or JSON to confirm.)
3. Why is storing `habit_id` in a check-in useful instead of writing the full habit name every time? Give one clear reason.
4. Add one **imaginary** (on paper only) check-in record for `habit_id = 102` on `2026-04-22` with `completed: true`. Write it as (a) a JSON object and (b) one table row with appropriate columns. Use a new placeholder `id` like `1004`.

**Completion check:**
- [ ] I traced `check_in 1003` to the correct habit using IDs.
- [ ] I explained one benefit of ID-based relationships.
- [ ] I created one new check-in in both JSON-object form and table-row form with consistent values.

### Part 4: Quick reflection (3 min)
Answer briefly in your notes:
- In one sentence, how are JSON and a database related?
- In one sentence, why are they **not** interchangeable formats?
- What data topic are you previewing tomorrow? (Answer: APIs — how programs request and exchange data.)

**Completion check:**
- [ ] I can distinguish JSON (a text format for structured data) from a database (organized, persistent storage).
- [ ] I noted that tomorrow's topic is APIs.

---

## Quiz (answers at the bottom)

1. What is **JSON**, and what is it used for?
2. What is the difference between an **array** and an **object** in JSON?
3. In the habit-tracker JSON example, why is `habits` written with square brackets `[ ]`?
4. Define **database**, **table**, **row**, and **column**.
5. What is an **ID**, and how does `habit_id` create a relationship in the example?
6. How can the same habit-tracker information be shown as JSON and as relational tables? What stays the same?
7. Are JSON and a database interchangeable formats? Explain briefly.

<details>
<summary>Answers</summary>

1. **JSON** (JavaScript Object Notation) is a text format for representing structured data using objects, arrays, and values. It is commonly used to store structured data in text form or exchange data between parts of programs.
2. An **array** is an ordered list of items (written with `[ ]`). An **object** is a collection of named fields/key-value pairs (written with `{ }`).
3. `habits` is an **array** because it holds an ordered list of habit records. Each item in that list is a habit object.
4. A **database** is organized, persistent storage for data. A **table** organizes records of one type into rows and columns. A **row** is one record in a table. A **column** is a named kind of value that each row in the table can have.
5. An **ID** (identifier) is a value that uniquely identifies a specific record. `habit_id` stores the ID of a habit inside a check-in record, showing which habit that check-in belongs to (a relationship between records).
6. In JSON, the data can be represented with nested objects and arrays of objects; in relational tables, the same information can be split into tables with rows and columns. The underlying information and relationships (such as which check-ins belong to which habits via IDs) can stay the same even though the representation changes.
7. No. **JSON** is a text format for representing structured data, while a **database** is organized, persistent storage (and often a system for managing data). They are related and can work together, but they are not the same thing and not interchangeable formats.

</details>

---

## Notes template

```text
Week 3 Day 4 — Data Basics

JSON I can identify:
- Object example:
- Array example:

Habit-tracker structures I traced:
- One habit as a JSON object (fields/values):
- Same habit as a table row (columns/values):

Relationships via IDs:
- Example (check-in -> habit):
- Why IDs are useful:

JSON vs database (in my own words):
- JSON is:
- A database is:
- They are related but not interchangeable because:

One question I still have:
-
```

**Tomorrow:** APIs — how programs request and exchange data.
