# Worked solution: Week 2 · Day 7: Review, Quiz and Tracing a Web Project

This exercise asked you to sort the files of a small habit tracker, trace a page load from the address bar, and trace adding and completing a habit. This is one good way to do it, and your own answer can differ.

## Task 1: Files and structure

`README.md` is source and documentation: it explains the project to a person. `.env` is configuration, and it is the private one. `src/` is source: `index.html`, `styles.css` and `app.js` are the files the project is built from. `node_modules/` is generated and holds downloaded packages, and the exercise says to ignore it while tracing, which is also the right habit when reading: you do not learn about this app by reading other people's libraries.

To change the page title text shown to users, edit `src/index.html`. The visible heading near the top of the body is there, and so is the browser tab title inside the head. Both are structure, so both live in the HTML, not in the stylesheet or the script.

You should not put a real API key in this structure because everything in `src/` is sent to the browser. A visitor can open the developer tools and read the HTML and JavaScript, so a key placed there is public even if it looks hidden. The `.env` file is also not a safe hiding place in a page like this, because this project has no server to read it. The right approach is to keep the key in `.env` on a server, use it only in backend code, and let the browser ask that backend for what it needs. In shared examples, use a placeholder such as `your_api_key_here`.

## Task 2: Trace from URL/request to browser

The address `http://localhost:3000/src/index.html` has four parts. The scheme is `http`, because this is local development without encryption. The host is `localhost`, meaning this same computer. The port is `3000`, which selects the local server process listening there. The path is `/src/index.html`. There is no query and no fragment.

The browser turns `localhost` into the loopback address, opens a connection to port 3000 and asks for that path. The local server replies with the HTML file and a success status. As the browser reads the HTML, it finds two more requests. The stylesheet link in the head makes it fetch `styles.css`, and the script tag at the end of the body makes it fetch `app.js`. Both are relative to the same folder, so they resolve to `/src/styles.css` and `/src/app.js`. The browser may also ask for a site icon, which is its own separate request.

The order matters. The HTML is read first and builds the structure: heading, input, button and empty list. The CSS is applied to those elements, so the list loses its bullets and items get spacing. The script runs after the body has been read, so it can find the input, the button and the list, attach its listeners, and run its first render, which draws nothing because the list of habits is still empty.

## Task 3: Trace a user action end-to-end

Clicking Add with "Read" typed in the input involves the input, the button and the list. The click event on the button fires first. The listener reads the input's value, trims the spaces, and stops if the result is empty, which is why a blank entry adds nothing. With "Read" it continues: it pushes a new habit object into the `habits` array with the text "Read" and `done` set to false, clears the input, then calls the render function.

The state changes at the moment of the push, so `habits` goes from empty to one item. The render function is what changes the screen: it clears the list, then builds a list item for each habit, with a span holding the text and a button labelled "Done", and adds them to the page.

Clicking Done works differently. The click is caught by a listener on the whole list rather than on each button, so the event bubbles up to the list and the listener checks whether the thing clicked was a button. It reads the stored index from that button, flips that habit's `done` value to true, and calls render again. On this second render the list item gets the extra class `done`, and the CSS gives that class a line through the text and a gray color. So the state change is one boolean, and the visible result comes from the re-render plus the stylesheet.

Everything here is frontend only: the HTML gives structure, CSS gives style, and JavaScript holds the state in memory and updates the page. Nothing is sent anywhere, so a refresh starts from an empty array and the habits are gone. To keep them, the backend and the database would need to change. The backend would receive, check and store each habit, the database would hold them, and on load the page would ask the backend for the saved list instead of starting empty.

## What a strong answer shows

- You can say which file loads which, and why the script runs after the body exists.
- The trace follows events, then state, then re-render, in that order.
- You distinguish the first click, which changes the array, from the second, which flips one flag.
- You can point to the exact place where the visible "done" style comes from.
- You separate what the browser does alone from what would need a server and a database to survive a refresh.
