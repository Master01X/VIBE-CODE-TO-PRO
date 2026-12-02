# Worked solution: Week 1 · Day 7: Review, Quiz and Your Manifesto

This practice asks you to write a personal document that explains how you will work with AI, make decisions and respond when a result fails. The following is one good way to structure it; write it in your own words and adapt it to your project.

## Part 3: Write your manifesto

**My role.** I am the director. The AI is a fast, literal assistant that can write patterns, explain code and propose options, but it does not know my project unless I put the decisions on the desk. I decide what the app is for, who uses it and what gets accepted. I am responsible for every result I ship.

**What I will hand to the AI.** I will delegate repetitive setup, familiar code patterns, explanations, test ideas and comparisons between standard approaches. These tasks are usually well represented in its training data. I will still run the result and review it rather than assuming a fluent answer is correct.

**What I will keep for myself.** I will decide the product goal, the version 1 scope, the business rules, the overall architecture and which information must remain private. I will make the important choices for security, money, passwords and personal data. I will use the AI to explain or compare options, but I will not let it make those decisions silently.

**My rules.**

1. I will give context, constraints and examples before asking for code.
2. I will make small requests and keep the project working after each change.
3. I will not accept code I cannot explain in my own words.
4. I will run the normal case and at least one odd case on every meaningful change.
5. I will look up unfamiliar functions, packages and APIs in official documentation.
6. I will never paste passwords, API keys or private user data into a chat.
7. I will save a baseline and a clear project state before I let an agent edit many files.

**When things go wrong.** I will treat an error as information. I will read the message, find the file and line, and identify what value or rule was missing. If a result is false or incomplete, I will stop and explain the issue rather than asking for a random rewrite. If I find assumptions in a demo, I will turn them into explicit requirements. When an answer is missing a package or API, I will verify it before using it.

**A promise to myself.** For the next eleven weeks, I will choose deliberately, review carefully and learn one why question from every piece of code I accept.

Save this manifesto in a location you will revisit. You can ask the AI to point out vague rules or contradictory commitments, but you decide which feedback is useful. A strong rule should describe a check you can actually perform. "I will verify packages" is more useful than "I will be careful."

For the best result, include one example from your own app beside each role or rule. You might mention the streak calculation when describing architecture, or missing data when explaining why you review edge cases. These examples make the document practical without tying it to a particular AI product or a universal project structure.

## What a strong answer shows

- The role is clear and keeps decision-making and responsibility with the learner.
- Delegated tasks are suitable for AI and remain subject to review.
- Architecture, scope and sensitive decisions are kept by the learner.
- Rules are specific and checkable.
- The error response is calm, evidence-based and does not rely on endless retrying.
