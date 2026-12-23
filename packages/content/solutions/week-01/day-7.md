# Worked solution: Week 1 · Day 7: Write Your Manifesto

This practice asks you to repair three weak rules, write your own one-page manifesto and test it against a hard moment. Your page lives in the Manifesto Editor; the answer box only needs the short answers from each step. This is one good way to do it, about a small habit tracker. Yours should sound like you and be about your own project.

## Step 1: Repair three weak rules

The first weak rule was "I'll try to be careful with private information." The words "try" and "careful" leave a way out. A better rule: before I paste anything into a chat, I replace names, passwords and keys with placeholders. The check: there is a real name or key in my chat history.

The second was "I'll double-check what the AI says when possible." It does not say what to check or how. A better rule: when the AI names a package or function I do not know, I open its official page before I use it. The check: my project uses something I never looked up.

The third was "I'll keep my chats clean and also save my work properly." That is two rules in one sentence. Rule one: when I start a new feature, I start a fresh chat with a short summary of the project. The check: one chat covers two features. Rule two: when a change works, I save a copy before I ask for the next one. The check: something broke and I had no working copy to go back to.

## Step 2: Write your page

**My role.** I decide what my habit tracker does and who it is for. The AI writes quickly, but it has never seen my notes or met my users. If something breaks, that is my responsibility.

**What I will hand to the AI.** Page layouts, simple forms, test ideas and explanations of errors. Many people have written these before, so it has seen plenty of examples.

**What I will keep for myself.** How a streak is counted, what happens on a missed day, what goes into version 1, and anything about personal data. A wrong guess here would change what the app means.

**My rules.**

1. When I start a feature, I open a fresh chat with a five-line summary of the app. Check: one chat covers two features.
2. I ask for one change, then I run the app before I ask for another. Check: I sent two requests without running it.
3. Before I keep a change, I explain it in one sentence. Check: there is code I cannot explain.
4. When the AI says something is fixed, I repeat the steps that broke it. Check: I believed "fixed" without trying it.
5. Before I install a package, I open its official page. Check: there is a package I never looked up.
6. Before I paste, I replace names and keys with placeholders. Check: there is a real one in my chat history.

**When things go wrong.** I read the message and find the file and line. I tell the AI what I expected and what happened instead. If two fixes in a row fail, I go back to the last copy that worked and think again.

**A promise to myself.** By the end of the course, I can explain to a friend how my streak is counted, down to the code.

My hardest rule is number 4, because "fixed" is what I want to hear when I am tired. Last week I believed it twice and found the same bug the next day.

## Step 3: Run the pressure test

The moment: the AI replies "Done! All tests pass", but I never saw anything run. Rule 4 covers it. I would ask which tests ran, run them myself, and repeat the steps that used to fail.

A second moment: it is 11pm and the AI offers a 400-line change that fixes everything. Rule 3 says I cannot keep it, because I cannot explain it. But what do I show tomorrow? None of my rules makes sure that I have a working copy. That is a gap, so I add rule 7: when a change works, I save a copy before I ask for the next one. Check: something broke and I had no copy to go back to.

Then I save version 1 with the note "First version; the pressure test added rule 7."

## Step 4: Check two rules in other tools

In Assumption Hunter, rule 1 helps with a hidden assumption: the AI guessed that a habit can only be ticked once a day. My summary now says so, and the AI no longer has to guess.

In Hallucination Spotter, rule 5 tells me which source to use: the package's official page, not the AI's own description of it.

## What a strong answer shows

- The role keeps decisions and responsibility with the learner.
- Every rule has one action and a check that shows when it was broken.
- The rules cover context, small steps, checking claims, reviewing code and secrets.
- The text is about the learner's own project, not a copy of the sample.
- The pressure test found a gap, or shows clearly which rule covers each moment.
- A first version is saved with a note.
