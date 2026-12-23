# Week 7 · Day 6: Organize the Whole App

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~35 min  |  **Quiz + notes:** ~10 min

## What you'll learn today

- How to choose between a **sidebar**, **tabs** and a **top bar** for the main sections of an app
- How to decide whether a feature belongs **on a screen**, **in a menu** or **in Settings**
- How to build a Settings page with clear **groups**, in a useful order
- Why **reset** and **delete** come last, and stand apart from everything else
- How to **group** and **label** content so that people find things without searching
- How to ask an AI to reorganize an app without losing any feature

---

## Safety and boundaries

- The practice uses a **fictional app**. Do not paste private screens or real user data into an AI tool.
- Moving a feature can hide it. Before you let an AI reorganize a real app, save a working version, and keep a list of every feature so that you can check that none is missing.
- Never test a delete or reset button on data you need. Use sample data.

---

## 1. Why a good app can still feel messy

Apps grow one feature at a time. Each time, the AI puts the new button where there is room. After twenty features the main screen has eleven buttons, two places to change your name, and a "Delete everything" next to "Save".

Nothing is broken, but people cannot find things. The fix is not a new color. It is a decision about **where each thing lives**.

You already have two tools for this: the **app map** from the wireframing lesson, with main sections and the features in each, and **grouping** from the layouts lesson. Today you use them for the whole app.

For every feature, ask three questions:

1. **How often** do people use it: every day, sometimes, or once?
2. **What does it act on:** the whole app, one screen, or one item?
3. **What happens if somebody presses it by mistake?**

---

## 2. Sidebar, tabs or top bar

The **main navigation** is the set of links that is always there and takes people to the main sections. Three patterns cover most apps:

| Pattern | Works best for | Watch out for |
|---|---|---|
| **Sidebar** (a list at the left) | Computer apps with about four to eight sections that people switch between all day | Takes up width, so it must fold away on a phone |
| **Tabs** (a row, at the bottom on phones) | Phone apps with three to five sections of equal importance | Six or more tabs become too small to read and tap |
| **Top bar** (a row of links at the top) | Websites with a few pages that people mostly read | Long names and many links do not fit |

How to choose:

- Start with the device people use most, then with the number of sections.
- Show **where the user is now**: mark the current section, and not with color alone.
- Keep the same sections in the same order on every screen.
- One app can use two patterns for the same sections, such as a sidebar on a wide screen and tabs on a phone. The names and the order stay the same.

If you need more than about eight main sections, the problem is rarely the pattern. Some of them are probably not main sections.

> **Jargon check:** Tabs can also switch between views inside one screen, such as "Open" and "Done". Those are not main navigation.

---

## 3. On the screen, in a menu or in Settings

After the main sections, every other feature needs a home:

| Home | Put it there when | Example in a notes app |
|---|---|---|
| **A main section** | It is a place people go to, often, to do a whole job | All notes |
| **On the screen, as a button** | It is the main action of that screen, used often | New note |
| **In a menu** (often three dots) | It acts on one item, and people need it now and then | Duplicate this note |
| **In Settings** | It changes how the whole app works, and people choose it rarely | Text size |

Three rules help with the difficult ones:

- **One screen, one main button.** If five buttons all look important, none of them is.
- **Keep an action close to what it acts on.** "Rename this note" belongs in the note's menu, not in Settings.
- **Do not hide what people need daily.** A menu saves room, but it also hides things. If search is hidden in a menu, many people never find it.

---

## 4. Settings that make sense

A settings page becomes a pile of switches when nobody sorts it. Five groups are enough for most apps:

| Group | What goes in it |
|---|---|
| **Account** | Name, email, password, sign out |
| **Appearance** | Theme, text size, reduced motion |
| **Notifications** | Which messages to send, when and how |
| **Data and export** | Export a copy, back up, import, delete my data |
| **Advanced** | Things few people need, such as developer options |

Use only the groups you need. An app without accounts has no Account group.

### Order by use

Put the groups and settings that people change most often at the top. Do not sort them by the alphabet, or by the day you built them. **Advanced** comes near the end, because most people should never need it.

### Reset and delete: last and apart

Actions that cannot be undone need the most care:

- Put them at the **very end** of their group or page, never beside a daily button.
- Keep them **apart**: more space, their own heading, and a clear label such as "Delete my account".
- Say **what will be lost**, and ask again before it happens.
- Offer an **export first**, so that people can keep a copy.

---

## 5. Group and label the content

A label is a promise about what is behind it. Good labels let people find things without trying every door.

- **Use the words of your users.** "Bills" is better than "Financial documents", if that is what they say.
- **Name what is inside.** "Stuff", "More" and "Misc" say nothing. A group called "Other" is a sign that the groups are not right yet.
- **Start a button with a verb:** "Export backup", "Add expense". A section is a noun: "Backups", "Expenses".
- **One name for one thing.** If it is a "project" in the menu, it is not a "workspace" in Settings.
- **Keep lists short.** From about seven entries on, split a list into groups with headings.

### Test it in two minutes

Give somebody the names of your sections, without the screens. Ask: "Where would you go to change your email?" If they choose wrongly, change the label or the place, not the user.

---

## 6. A real example: the full backup in Vibely

Vibely, the app you are learning with, can save a full backup of your saved data as one file, and read it back in. Where should that live? Use the three questions from the start of this lesson.

- **How often?** Rarely: before you change computers, or now and then to be safe.
- **What does it act on?** The whole app, not one lesson. So it does not belong on a lesson page or in a lesson's menu.
- **What if somebody presses it by mistake?** Exporting is harmless. Importing is not, because it **replaces the saved data**.

So its home is **Settings, in the group Data**. Two buttons sit together there: **Export backup** and **Import backup**. The labels start with a verb and say what happens. A line above them says that exports never include API keys, because people wonder about that at exactly this point.

After you choose a file to import, Vibely stops and warns you: importing replaces your current saved data and cannot be undone. The button that is already selected is **Cancel**, so a quick press of Enter changes nothing.

Look at Settings in the Vibely computer app now. The left side is a list of groups, such as Usage, Appearance and accessibility, and Data. You choose a group and see only its settings, instead of one very long page.

One thing could still be better, and you can judge it yourself: the two buttons stand side by side and look the same, although one is harmless and the other replaces your work. By the rules of this lesson, Import should stand a little apart.

---

## 7. Worked example: reorganizing PlantPal

**PlantPal** (fictional) is a phone app for watering house plants. Its home screen has nine buttons in one grid: My plants, Add plant, Today, Dark mode, Rename plant, Export, Delete all plants, Reminder time, Plant tips.

**Main sections.** Three things are places people go to: **Today**, **My plants** and **Tips**. It is a phone app with three sections, so tabs at the bottom fit.

**Every other feature gets one home:**

| Feature | Home | Why |
|---|---|---|
| Add plant | Button on My plants | The main action of that screen |
| Rename plant | Menu of one plant | Acts on one item, needed now and then |
| Dark mode | Settings, Appearance | Changes the whole app, chosen once |
| Reminder time | Settings, Notifications | Changes when messages arrive |
| Export | Settings, Data and export | Rare, and about all the data |
| Delete all plants | Settings, end of Data and export, apart | Cannot be undone |

**The request to the AI:**

> "Reorganize PlantPal without changing what any feature does. Use three bottom tabs in this order: Today, My plants, Tips. Move each feature to the home in this table. In Settings, use the groups Notifications, Appearance, and Data and export, in that order. Put Delete all plants at the very end, 24px apart, with a question before it deletes. Do not remove or rename any other feature. At the end, list all nine features and where each one is now."

**The check:** compare the AI's list with your own list of nine. Then open the app and find each one by hand.

---

## Key terms (add to your notes)

| Term | Meaning |
|---|---|
| **Main navigation** | The links that are always there and lead to the main sections |
| **Sidebar** | A list of sections at the side of a wide screen |
| **Tab** | One of a few equal sections in a row, often at the bottom of a phone screen |
| **Top bar** | A row of links at the top, common on websites |
| **Menu** | A list of actions that opens when asked for, often behind three dots |
| **Settings group** | Settings with the same purpose under one heading |
| **Destructive action** | An action that removes something and cannot be undone, such as delete or reset |
| **Label** | The words that name a section, button or group |

---

## Practice / Exercise (≈35 min): Reorganize a messy app

**Goal:** Give every feature of a fictional app one clear home, and write a request that lets an AI move them safely. Use plain text only.

**ClubHub** (fictional) is a phone app for a sports club. Its home screen shows all of this in one long list: Match calendar, Text size, Members, Add match, Delete my account, Cancel this match, News, Export my data, Match reminders, Change my email, Share this match, Misc.

### Step 1: Choose the main sections (8 min)

**Task:** Pick the features that are places people go to. Choose a sidebar, tabs or a top bar for them, and write one sentence that says why.

**Completion check:** You have three to five sections, and your reason names the device and the number of sections.

### Step 2: Give every feature one home (12 min)

**Task:** Make a table with the columns: feature, home, why. Homes are: main section, button on a screen, menu of an item, Settings.

**Completion check:** Every feature has exactly one home, and every reason says how often it is used or what it acts on.

### Step 3: Design the Settings page (8 min)

**Task:** Sort the settings into groups, and write the groups and settings in order. Mark what stands apart at the end. Decide what to do with "Misc".

**Completion check:** The order follows use, deleting the account is last and apart, and no group is called "Misc" or "Other".

### Step 4: Write the request to the AI (7 min)

**Task:** Write a request that names the navigation, the home of each feature, the order of Settings, and what must not change. Ask for a list of all features at the end.

**Completion check:** Somebody else could check the result against your request, feature by feature.

### Use the App Organizer

1. Open **App Organizer** from Spec Pack (Full-stack design) and sort the features of three messy apps into sections, menus and settings.
2. When a message about a late request arrives, decide where the new feature goes, and explain your map in your own words.

### Final checklist

- [ ] I can choose between a sidebar, tabs and a top bar, and say why
- [ ] I can say whether a feature belongs on a screen, in a menu or in Settings
- [ ] My settings are in clear groups, ordered by use
- [ ] Reset and delete are last, stand apart and ask before they act
- [ ] Every label uses the words of the users, and no group is called "Misc" or "Other"
- [ ] I kept a list of all features, so that none gets lost
- [ ] I used only fictional apps and sample data

---

## Quiz (answers at the bottom)

1. Which three questions help you decide where a feature lives?
2. A phone app has four sections of equal importance. Which navigation fits, and why?
3. "Rename this photo" is in Settings. Why is that wrong, and where does it belong?
4. Name four common settings groups, with one example in each.
5. Where do "Reset" and "Delete my account" go on a settings page, and what must happen before they act?
6. Why does the full backup of Vibely live in Settings, and not on a lesson page?
7. You ask an AI to reorganize an app. How do you make sure that no feature gets lost?

<details>
<summary>Answers</summary>

1. How often people use it, what it acts on (the whole app, one screen or one item), and what happens if somebody presses it by mistake.
2. Tabs, usually at the bottom. They suit phones and three to five equal sections, and the thumb reaches them easily.
3. It acts on one photo, not on the whole app. It belongs in the menu of that photo, close to what it changes.
4. Four of: Account (email), Appearance (theme), Notifications (reminder time), Data and export (export a copy), Advanced (developer options). Other fitting examples are fine.
5. At the very end and apart from the other settings. The app says what will be lost, offers an export first, and asks again before it acts.
6. It is about the whole app, people need it rarely, and importing replaces the saved data, so it should not sit beside daily buttons.
7. Write a list of all features first, tell the AI not to remove or rename any, ask it for a list of where each one is now, and compare the two lists by hand in the app.

</details>

---

## Your notes template

```text
Today I learned:
-
My main sections, and the navigation I chose:
-
A feature I would move, and its new home:
-
My settings groups, in order:
-
What stands last and apart:
-
A label I would change:
-
```

**Next week:** Begin Week 13 with databases: what your app stores, and how tables, rows and relationships keep it in order.
