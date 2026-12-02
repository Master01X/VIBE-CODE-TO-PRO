# Worked solution: Week 4 · Day 5: Data Modeling for Beginners

This practice asks you to sketch entities, fields, records and a relationship before writing code. This example uses the lesson's Library Hold Tracker and fictional placeholder records only.

## Step 1: Pick a fictional product and goal

The product is a Library Hold Tracker. Its goal statement is: "This product needs to remember fictional library members and the books they have placed on hold so that a learner can see which hold belongs to which member."

This statement describes the information the product needs, not a particular database or screen. It does not rely on a real library account, real reader, or actual catalogue. The scenario is deliberately narrow: one member may place more than one book on hold, and a hold record belongs to one member.

The goal helps decide which details belong in the sketch. If a candidate field does not help identify a member, describe a hold, or connect one to the other, leave it out unless the goal changes.

## Step 2: Identify entities and fields

The two entities are **Member** and **Hold**. Member is a type of thing; a person's nickname is a field, not a separate entity. Hold is a specific request record.

Member fields:

- `member_id`: unique placeholder identifier.
- `display_name`: fictional name shown in the exercise.
- `active`: whether the sample member is active.

Hold fields:

- `hold_id`: unique identifier for this hold.
- `member_id`: reference to the member who made it.
- `book_title`: placeholder title.
- `status`: for example, pending or ready.

Each field supports identifying a record, showing whose hold it is, naming the requested book, or describing its current state. Contact details are unnecessary for this goal, so they are not included.

This keeps the distinction clear: Member and Hold are the entity types, while `display_name` and `book_title` are attributes. An Alex row or a pending Sample Atlas row is a record.

## Step 3: Sketch tables with IDs and sample rows

The **Member** table has columns `member_id`, `display_name` and `active`. Its two sample records are `member_1, Alex, true` and `member_2, Sam, true`.

The **Hold** table has columns `hold_id`, `member_id`, `book_title` and `status`. Its three sample records are:

- `hold_1, member_1, Sample Atlas, pending`
- `hold_2, member_1, Garden Stories, ready`
- `hold_3, member_2, River Notebook, pending`

Each ID is unique within its table, and every record has a value for the fields needed in this example. The example names and titles are invented placeholders.

Read each line as one record and each label as a field. Keeping the same field order within each table makes it easier to compare rows and later trace a hold back to its member.

This quick cross-check makes IDs more than labels: their consistency lets you verify a relationship without repeating all the member's details in every hold record.

## Step 4: Connect the records

One Member can have many Holds, while each Hold in this simple model belongs to one Member. That is a one-to-many relationship.

`Hold.member_id` is the foreign-key reference. To check it, follow `hold_1` to `member_1`, which matches Alex. `hold_2` also points to `member_1`, so Alex has two holds. `hold_3` points to `member_2`, which matches Sam. Every reference points to an existing Member ID.

This is the one-to-many direction: one member record can be referenced by multiple hold records. If a hold pointed to a missing member ID, the sketch would contain a broken relationship and should be corrected before implementation.

For example, `hold_1` does not need to copy Alex's display name. It stores `member_1`, and the Member sketch supplies the matching display name when you need to identify the person.

## Step 5: Review and trim

Keep only fields that support the stated goal. The Member ID distinguishes records, display name helps identify the placeholder member, and active indicates whether the sample member is current. The Hold ID distinguishes requests; member ID links it; title names the book; status shows the request state.

Do not add real phone numbers, addresses, library-card numbers, passwords, payment details or personal reading histories. They are unnecessary for this learning model and could expose sensitive information. If the goal changes, review the fields again rather than collecting data "just in case."

The model is a planning sketch only. It does not select a database, define technical column types or require code. A smaller model is easier to explain and safer to review.

## What a strong answer shows

- Entities, fields and individual records are not confused.
- Each entity has an ID and only necessary fields.
- Sample rows use fictional placeholders with unique IDs.
- The one-to-many relationship is represented on the many side.
- Every foreign-key reference matches an existing member record.
