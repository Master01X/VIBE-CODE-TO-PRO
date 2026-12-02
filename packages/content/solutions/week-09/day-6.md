# Worked solution: Week 9 · Day 6: AI Features, Untrusted Content, and Usage Limits

This exercise reviews StudySprint’s fictional note-summary feature and assigns controls to the application, model guidance, people, and provider settings. This is one layered offline design; your own choices can differ if permissions and limits are enforced outside the prompt.

## Step 1: Mark trusted boundaries (8 min)

The server-side ownership check before loading a learner’s notes is application-enforced. So are input-size and request limits, because the server must apply them rather than trusting a browser counter. The instruction to treat note text as content to summarize, not as new authority, is model guidance; useful, but not a security boundary. A learner reviewing a summary before saving it is human review. A provider-account spending cap is a provider/account control.

These categories work together. The model receives only the selected notes the learner is allowed to access, and the application does not give it permission to change records. The model’s answer does not prove the learner is authorized, and a prompt cannot replace the server’s access check. The design starts read-only and requires validation and confirmation before a result is saved. I identify the controls separately so a reviewer can see which component is responsible for each one.

## Step 2: Complete the design table (12 min)

The learner may summarize only their own selected notes, after the server checks ownership. The model receives only the selected note text and a narrow instruction to produce a summary; no unrelated profile data, secrets, or other learners’ notes are included. The model has no write-capable tools and no general-purpose access. If a saved summary is offered, the learner reviews and confirms it, and the application validates the result before saving.

The server enforces input-size and request-rate limits at the appropriate account boundary, while the provider account has a cost cap. When a quota is reached, StudySprint stops the request safely and displays a clear message such as “Summaries are temporarily unavailable; try again later.” It does not retry repeatedly or imply the summary was saved. These rules answer who can submit content, what is sent, what the model can do, who approves a change, where limits apply, and what happens when they are reached.

## Step 3: Make a paper usage plan (8 min)

For a fictional learner, expected normal use is a few summaries of selected notes during a study session, not continuous repeated calls. I choose a maximum input size that the product team can justify based on the expected notes and the feature’s needs; the exact value remains a product decision, not an invented industry fact. The server enforces that limit and a bounded request rate before sending any model call.

The product owner is responsible for receiving and reviewing the aggregate budget alert. If the input or usage limit is reached, the learner sees a plain explanation and a safe next step, such as choosing fewer notes or waiting until later. If the provider is unavailable, the feature stops rather than looping retries. The plan tracks request counts, input and output sizes, and elapsed time without storing note text or generated summaries just to estimate usage. No request is sent in this exercise.

## Step 4: Write a review checklist (7 min)

- Does the server check the signed-in learner’s access before loading each selected note?
- Is only the minimum authorized content needed for a summary sent to the model?
- Are connected tools narrow and read-only, with no permission to change records?
- Is model output checked before use, and does a person confirm important changes?
- Are input, request-rate, timeout, and cost limits applied outside the browser?
- Is there a clear fallback when the provider is unavailable or a quota is reached?
- Are usage measures aggregated without storing prompt or answer text?

These checks cover access, data minimization, capability boundaries, output handling, human review, and cost control. I would leave any unanswered item marked unknown with an owner and follow-up rather than treating a well-written prompt as evidence of safety. The checklist is for this fictional offline feature only and includes no attack prompt, real content, or live model call.

## What a strong answer shows

- External notes are treated as untrusted data rather than instructions.
- Application permissions and request limits are enforced outside the model.
- Data and tool capabilities are minimized, and important changes require review.
- Usage limits include a clear fallback and bounded retry behavior.
- Monitoring uses aggregate measurements without retaining private content unnecessarily.
