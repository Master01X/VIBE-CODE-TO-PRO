# Worked solution: Week 6 · Day 4: Multiple AIs, Taking the Wheel, and Time-Boxing Stuck Loops

This decision lab uses the fictional Book Nook badge bug to choose a careful next move. This is one good paper solution; another choice can be reasonable if it uses the evidence, names a trade-off and keeps verification with you.

## Step 1: Define the observable goal

**Expected behavior:** A book with status `finished` shows one "Finished" badge, while a book with status `reading` shows no badge.

**Actual behavior:** Every book shows a "Finished" badge, including books still being read.

**Acceptance criterion:** In a list with one finished book and one reading book, the finished book shows one badge and the reading book shows none. This is observable by looking at both cards after the same list is displayed.

The criterion describes both the positive case and the case that currently fails. It avoids vague wording like "make badges work." Since the scenario says two prompt-based fixes were tried but does not provide their exact outputs, do not invent extra details about what those attempts changed.

This comparison can be checked using two fictional records without needing to know anything about a real user's library.

## Step 2: Choose a mode for the next move

Choose **Option B: Take the wheel**, provided you understand the status field and can trace the badge condition. The proposed small change is to show the badge only when the book's status equals `finished`, rather than merely when a book card exists.

This is localized and can be described in one sentence, so another broad prompt may cost more context and could rewrite nearby code. The trade-off is that a manual edit can still be wrong; you must inspect the condition and check a reading and a finished example. If you do not understand the status value or the code path, do not guess—switch to a planning question or ask for an explanation before editing.

If you take the wheel, keep the edit limited to the condition that decides whether the badge appears.

## Step 3: Draft a decision note

**Current goal:** Show the badge only for finished books.

**Evidence:** The current page shows it for both `reading` and `finished` books. The latest suggestion mentions adding the badge element but not checking status.

**What I tried:** Two prompt-based fixes; the latest did not state the status condition.

**Why this next move:** The condition appears local and understandable, so a one-line manual adjustment may be clearer than another broad prompt. The trade-off is possible human error.

**Human check:** Compare one `reading` and one `finished` book against the acceptance criterion, then review the changed condition.

**Privacy/scope:** Use placeholder titles only; share no private source or credentials.

**Next step:** Give this small check one short time-box, then reassess.

This records evidence and decision rationale rather than frustration.

## Step 4: Stress-test your decision

One risk is using the wrong status value or changing the badge condition too broadly. If a finished book loses its badge, or the logic is unclear, stop and ask for a focused explanation instead of layering on another guess.

Switch options if the fix is not localized, the status model is uncertain, or the same failure repeats. A planning pass can clarify the state names; a second opinion can critique that plan if you share only the relevant safe evidence.

A second AI agreeing with the condition is not independent proof. Both may rely on the same assumption. You still need to compare the page behavior with the acceptance criterion and review the change yourself.

The acceptance check is the same regardless of which mode you choose, so switching modes does not remove your responsibility to verify.

## Step 5: Self-check

The plan uses expected and actual behavior, not just the feeling of being stuck. The next step is small: apply or describe the status condition, then check one reading and one finished book. Human review is included because model agreement cannot verify behavior.

This is a paper decision exercise. It does not depend on AI access, an account, network, installation or code execution. No secret, credential, private source or personal data belongs in the decision note.

If the manual fix is not understandable, the self-check should cause you to pause rather than claim success. Taking the wheel means informed control, not random trial and error.

If you cannot name the status field's meaning, the next safe action is to clarify it before making any change.

## What a strong answer shows

- Expected and actual badge behavior are distinct and checkable.
- The chosen move follows from the available evidence and includes a trade-off.
- The decision note names a human verification check.
- The learner knows when to switch approaches and time-box further attempts.
- AI agreement is treated as a suggestion, not independent proof.
