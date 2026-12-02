# Worked solution: Week 3 · Day 4: Data Basics — JSON, Arrays, Objects, and Databases

This practice asks you to identify JSON structures, map one habit record into a table, and trace a relationship by ID. It uses only placeholder habit-tracker data.

## Part 1: Label the JSON structure

The whole habit-tracker document is one object, as are the `user` object and each object inside `habits` and `check_ins`. That gives at least three objects:

- The top-level object.
- The `user` object.
- One habit object, such as the Drink water record.

Both arrays are `habits` and `check_ins`. `habits` contains an ordered list of habit objects. `check_ins` contains an ordered list of check-in objects.

For the Drink water object, the fields and values are:

- `id`: 101
- `user_id`: 1
- `name`: `Drink water`
- `goal_per_week`: 7
- `is_active`: true

The field names describe what is known, and the values contain the actual information. `habits` uses square brackets because it holds a list of multiple records. Each item uses curly braces because that record has named fields.

## Part 2: Map JSON to tables, rows, and columns

The `habits` table has five columns: `id`, `user_id`, `name`, `goal_per_week`, and `is_active`. It has two rows. The first row represents the Drink water habit. The second row represents Read 10 minutes.

The first JSON habit object matches the first table row:

- JSON `id: 101` appears in the `id` column.
- `user_id: 1` appears in `user_id`.
- `name: "Drink water"` appears in `name`.
- `goal_per_week: 7` appears in `goal_per_week`.
- `is_active: true` appears in `is_active`.

A database adds organized, persistent storage. The data can be queried, updated and kept after the app stops, rather than existing only as an unstructured block of text.

## Part 3: Trace relationships with IDs

Check-in `1003` refers to `habit_id = 102`. The habit with `id = 102` is Read 10 minutes, so check-in 1003 belongs to that habit.

Storing `habit_id` is useful because a check-in does not need to copy the full habit name. That saves repeated text and avoids mismatches if the habit name changes later. It also makes the relationship explicit: the check-in is linked to record 102.

Add one check-in for habit 102 on 2026-04-22 with `completed: true`. As a JSON object:

```json
{ "id": 1004, "habit_id": 102, "date": "2026-04-22", "completed": true }
```

As a table row, use these values:

- id: 1004
- habit_id: 102
- date: 2026-04-22
- completed: true

The names and number of fields match the existing check-in records.

## Part 4: Quick reflection

JSON and a database are related because both can represent named, consistently shaped records and relationships. JSON is text that can be exchanged or saved, while a database is organized persistent storage managed by a database system.

They are not interchangeable. JSON is a format, not a database engine or storage system, while a database is a system for organizing and retrieving many records over time. Tomorrow's preview is APIs, where one program requests and exchanges structured data with another program.

## What a strong answer shows

- Objects and arrays are distinguished using braces and brackets.
- The habit JSON fields are matched to exact table columns and values.
- ID relationships are traced from a check-in to the correct habit.
- The new record is consistent in JSON-object and table-row forms.
- JSON and database storage are described as related but distinct concepts.
