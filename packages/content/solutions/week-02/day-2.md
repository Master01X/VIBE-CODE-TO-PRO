# Worked solution: Week 2 · Day 2: Frontend, Backend, and Database

This practice asked you to sort eight app responsibilities into layers, trace one action across all three layers, and reflect on where the restaurant analogy helps. This is one good way to do it, and your own answer can differ.

## Part A: Classify real app responsibilities

1. **Show a "Sign in" form with email and password fields:** Frontend. Fields, labels and layout are things the user sees and types into.
2. **Check that a password meets the app's rules before creating an account, as the final check:** Backend. The browser can warn early, but the rule has to be enforced on the server where the user cannot change it.
3. **Store a user's saved posts so they appear next week:** Database. This is information that must survive a refresh and a restart.
4. **Display "Loading..." after the user clicks Save:** Frontend. It is temporary screen feedback, and nothing is remembered yet.
5. **Reject a request where User A tries to delete User B's comment:** Backend. Ownership is a permission rule, and rules belong where they are enforced.
6. **Keep a list of all orders and which user each order belongs to:** Database. These are remembered facts with a relationship between two records.
7. **Show the message "That username is already taken":** More than one layer. The database holds the existing accounts, the backend compares the new name with them and decides, and the frontend displays the message.
8. **Decide the total price of an order using pricing rules and discounts:** Backend. The calculation is a business rule, and it must be the same for every user. The frontend may only display the result.

## Part B: Trace one request through all three layers

1. **Action chosen:** A user saves a new note titled "Ideas for Week 2".
2. **Frontend:** The user types the title and some text, then clicks Save. The page shows a saving state and sends a request containing the title and the text, along with the fact that this is the signed-in user.
3. **Backend:** It receives the request and checks the rules. Is the title empty? Is the text too long? Is the user signed in and allowed to create notes? If the checks pass, it prepares a note record with an owner, a title, the text and a created time, then asks the database to store it.
4. **Database:** It inserts one new note record and returns the new note's identifier, so the app can refer to this exact note later.
5. **Response back to frontend:** The backend replies with success and the saved note. The page adds "Ideas for Week 2" to the top of the list, clears the fields and shows the note as saved.
6. **One failure case:** The connection drops after Save is clicked but before the reply arrives. The backend may never have been reached, or it may have saved the note without the reply getting home. The frontend cannot confirm anything, so it should show "Could not save, try again" and keep the typed text on screen. The layer most involved is the frontend and the network; if the request never arrived, the database was never touched.

## Part C: Reflection

The restaurant analogy helped most with the shape of the journey: an order is placed in the dining room, prepared in the kitchen, and the ingredients come from the pantry. That made it easy to remember that the user never talks to the database directly. It felt too simple once I traced the save, because one click produced several steps and the reply could fail on the way back. The responsibility I now see differently is the "username is already taken" message. I used to think of it as a frontend message, but the decision is made by the backend after reading stored data, and the frontend only reports it. I also noticed that the pantry in the analogy sounds passive, while a real database does active work: it keeps records in order, finds them quickly and links them to each other.

## What a strong answer shows

- Each classification names a layer and gives a reason tied to that layer's job, not just a guess.
- The trace names specific information that is stored, such as a note with an owner and a created time.
- The backend part includes at least one real rule or permission check.
- The success case says what the user sees at the end, not only what the server did.
- The failure case is specific, and it names which layer is involved and what the database did or did not receive.
