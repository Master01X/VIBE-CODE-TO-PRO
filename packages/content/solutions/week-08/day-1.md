# Worked solution: Week 8 · Day 1: Databases for Beginners — Tables, Queries, Relationships, Migrations, and Seed Data

This practice plans a small ToolSwap database on paper, including relationships, a safe schema change, and sample rows. This is one good way to do it; your own schema can differ if it supports the same product needs and protects data.

## 7. Seed data: safe practice data, not production data

For ToolSwap, seed data is invented information that makes a practice scenario easy to reason about. I use names such as Alex Example and Sam Sample, ordinary tools such as a drill and a ladder, and dates chosen only for the example. My sample rows cover an available tool, a loaned tool, and an overdue loan so I can check the questions the app needs to answer.

I do not copy member records, addresses, phone numbers, private messages, payment details, passwords, or other real information into the exercise. I would not paste a private database address, token, or real production record into an AI chat either. If a proposed schema change needs review, I treat it as a draft: inspect what changes, consider existing records, plan a backup before a real change, and test the idea with safe sample rows. This practice remains on paper or in a local note; no live database is used.

## Step 1: Choose the product needs (5 min)

ToolSwap needs to answer three concrete questions. First, a member needs to see which tools are currently available before asking to borrow one. Second, the app needs to record which member borrowed a particular tool and the date it is due. Third, staff need to find loans that have not been returned and whose due date has passed.

Each need describes something a person can see or do, rather than naming a database feature in isolation. For example, “find overdue loans” implies that the app must remember a due date and whether the tool has been returned. It also suggests the result should identify the loan and tool, not expose extra member details. These needs are small enough for a first schema plan and connect directly to ToolSwap’s lending purpose. I would leave unrelated features, such as messaging or payments, out of this plan because they are not needed to answer these three questions.

## Step 2: Plan tables and columns (10 min)

I use three tables. The `members` table stores a member’s display name and join date, because members own or borrow tools. Its columns are `member_id`, `display_name`, and `joined_on`; `member_id` is the primary key. The `tools` table stores what is offered and its current status. Its columns are `tool_id`, `owner_member_id`, `tool_name`, `condition`, and `status`; `tool_id` is its primary key.

The `loans` table records each borrowing event. Its columns are `loan_id`, `tool_id`, `borrower_member_id`, `borrowed_on`, `due_on`, and `returned_on`; `loan_id` is its primary key. The first table supports identifying members, the second supports browsing and availability, and the third supports due-date tracking and loan history. The owner and borrower columns in the latter tables are links to members, not copies of a member’s name. Keeping the plan this small avoids collecting addresses or contact details that the stated needs do not require.

## Step 3: Map relationships and one query intent (8 min)

The first relationship is `tools.owner_member_id` pointing to `members.member_id`. It supports the question, “Which tools has this member listed?” The second is `loans.tool_id` pointing to `tools.tool_id`; `loans.borrower_member_id` also points to `members.member_id`. These links let ToolSwap identify the borrowed item and the borrower without repeating all their details in every loan record.

My query intent is: find each loan whose `returned_on` value is empty and whose `due_on` date is before today, then use its `tool_id` and `borrower_member_id` to show the relevant tool and borrower labels to authorized staff. The query involves `loans`, `tools`, and `members`. “Before today” distinguishes an overdue item from a loan due later. I would ensure the result contains only the information staff need for follow-up. The relationships earn their place because they support identifiable product questions rather than adding structure for its own sake.

## Step 4: Plan a safe schema change and migration review (7 min)

I propose adding a `category` column to `tools` so members can browse by categories such as “Power Tools” or “Ladders.” The change is needed for a specific feature: filtering the tool list by category. Existing tool rows would need a safe initial value, such as “Uncategorized,” or another explicit plan that keeps them valid. I would check whether the new column needs to allow an empty value and how the app handles older rows before calling the proposal ready.

Before any real migration, a reviewer should inspect the exact proposed change and confirm it does not rename or remove unrelated fields. Important data would be backed up first, and the change would be tried against disposable sample data in a controlled environment. If it causes trouble, the team needs a recovery or repair plan. An AI suggestion is only a proposal; it must not be applied automatically. In this exercise, I only write down the intent and safety review, and do not run a migration.

## Step 5: Add safe seed data (5 min)

I create two invented members: member 1, Alex Example, and member 2, Sam Sample. The tools are tool 101, owned by member 1, named “Cordless drill,” in good condition and available; and tool 102, owned by member 2, named “Step ladder,” in fair condition and loaned. These are fictional rows with no contact details.

For loans, I add loan 5001: tool 102, borrowed by member 1, borrowed on a fictional earlier date, due on a date before today in the exercise, and not yet returned. That row lets me test the overdue-loan query. I can also add a returned loan for the drill to show that returned items should not appear as currently overdue. I keep dates visibly illustrative and use no real person’s schedule or record. The rows are minimal but representative: they cover availability, ownership, a current loan, and the query’s overdue case. Nothing is imported from production.

## What a strong answer shows

- Each table and relationship supports a named ToolSwap product need.
- Primary and foreign keys make links between members, tools, and loans clear.
- The query intent says which records and fields determine its result.
- The migration includes a reason, existing-data impact, review, backup, and recovery thinking.
- Seed rows are invented, minimal, and useful for testing the planned behavior.
