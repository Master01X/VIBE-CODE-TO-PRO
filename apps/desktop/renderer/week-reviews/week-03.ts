import type { WeekReview } from './define.js';

export const WEEK_03_REVIEW: WeekReview = {
  recap: [
    {
      day: 1,
      title: 'How the internet works',
      text: 'A browser sends an **HTTP request** to a server; DNS turns a domain name into an IP address; the server replies with an **HTTP response** (status codes like `200 OK`, `404 Not Found`, `500 Internal Server Error`). URLs have parts (scheme, host, path, query, fragment). HTTPS encrypts the exchange.',
    },
    {
      day: 2,
      title: 'Frontend, backend, and database',
      text: 'The **frontend** (browser/UI) is what users see and interact with; the **backend** (server) applies rules and coordinates work; the **database** stores data so it persists. Trace actions across all three layers, and know where the restaurant analogy helps and where it breaks down.',
    },
    {
      day: 3,
      title: 'HTML, CSS, and JavaScript',
      text: '**HTML** gives structure/content, **CSS** gives style/appearance, **JavaScript** gives behavior/interaction. Events trigger behavior; removing one part shows its responsibility. Trace by asking: structure, style, or behavior?',
    },
    {
      day: 4,
      title: 'The terminal (safe and beginner-friendly)',
      text: 'The terminal is a direct text interface. Know **current directory**, **paths** (absolute/relative), **commands/arguments**, **output**, and **errors**. Practice `cd`, `ls`/`Get-ChildItem`, `mkdir`, run a harmless script, and read/recover from errors calmly.',
    },
    {
      day: 5,
      title: 'Files and project structure',
      text: "Projects live in a folder with a readable tree. Know `README.md` (docs), `package.json` (manifest/config), `.env` (private config), `src/` (source), `node_modules/` (generated dependencies). Keep secrets out of chats/commits — use placeholders. Don't edit generated folders directly.",
    },
    {
      day: 6,
      title: 'Reading code: tracing what a file does',
      text: 'Use a repeatable method: identify purpose → read top-to-bottom → track **inputs, state, outputs** → follow function calls/events → verify with "What would change if this line were removed?" Mark uncertainty and verify; don\'t blindly trust AI explanations.',
    },
  ],
  ideas: [
    '**Trace the journey.** From URL/request to response, and from click to all three layers.',
    '**Separate responsibilities.** Know what belongs in frontend/backend/database and in HTML/CSS/JavaScript.',
    '**Know your location.** In the terminal and in a project tree, where you are determines what happens.',
    '**Protect what matters.** Treat `.env`/secrets as private; verify unfamiliar packages and AI output.',
    '**Read before you accept.** Trace code, ask "what would change if removed?", and only accept what you can explain.',
  ],
  solid: 12,
  reread: 9,
  quiz: [
    {
      day: 1,
      ask: 'You type `https://example.org/habits/today` and press Enter. Name the scheme, host, and path, and trace the request from DNS through to rendering in one or two sentences.',
      answer:
        'Scheme `https`, host `example.org`, path `/habits/today`. DNS resolves the domain to an IP; the browser opens a connection and sends an HTTP `GET` request for that path; the server returns a response (headers/body) and the browser renders the HTML.',
    },
    {
      day: 1,
      ask: 'What is the difference between a request and a response? Who sends which?',
      answer:
        'A **request** is sent by the client (browser) asking for a resource/action; a **response** is sent by the server back with a status code, headers, and usually a body.',
    },
    {
      day: 1,
      ask: 'What do status codes `200`, `404`, and `500` mean, and whose problem is each (roughly)?',
      answer:
        "`200 OK` = success (server found/sent it). `404 Not Found` = server is up but that path doesn't exist (usually client/address issue). `500 Internal Server Error` = server failed while handling the request (server-side issue).",
    },
    {
      day: 2,
      ask: 'For each layer, give its main responsibility: frontend, backend, database.',
      answer:
        '**Frontend:** what the user sees and interacts with. **Backend:** rules/decisions/coordination and talking to the database. **Database:** persistent storage/retrieval of remembered data.',
    },
    {
      day: 2,
      ask: 'If a saved to-do disappears after refreshing the page, which layer would you investigate first and why?',
      answer:
        "The **database** (and the backend logic saving to it). If it's not persisted, a refresh won't bring it back.",
    },
    {
      day: 3,
      ask: 'For each language, say its job: HTML, CSS, JavaScript.',
      answer:
        '**HTML:** structure/content. **CSS:** style/appearance. **JavaScript:** behavior/interaction (responds to events).',
    },
    {
      day: 3,
      ask: "In JavaScript, what's the difference between defining a function and calling/listening for it (e.g. with an event listener)?",
      answer:
        "**Defining** a function writes the instructions; it doesn't run until it's **called** or triggered (e.g., an `addEventListener` fires on a click).",
    },
    {
      day: 4,
      ask: "What's the difference between an absolute path and a relative path in the terminal? Give a short example of each idea.",
      answer:
        '**Absolute path** starts from a drive/root (e.g. `C:\\Users\\Name\\Documents`). **Relative path** is from the current directory (e.g. `.\\vibe-terminal-practice` or `..`).',
    },
    {
      day: 5,
      ask: 'You see `README.md`, `package.json`, `.env`, `src/`, and `node_modules/`. Which generated directory should you not edit by hand, and which file in this list must stay private (not committed)?',
      answer:
        '`node_modules/` is the generated directory you should not edit by hand, and `.env` is the file that must stay private (not committed).',
    },
    {
      day: 5,
      ask: 'Why is `package.json` different from `node_modules/`?',
      answer:
        '`package.json` **declares** dependencies/scripts/metadata (source/config). `node_modules/` contains the **installed/downloaded** dependency code (generated).',
    },
    {
      day: 6,
      ask: 'When tracing an unfamiliar file, what three things do you track (the buckets), and why?',
      answer:
        "Track **inputs** (what comes in/events/data), **state** (what's remembered/changed), and **outputs** (what's produced/shown). This builds a mental story of the file.",
    },
    {
      day: 6,
      ask: 'What\'s the "remove this line" test, and when would it tell you a line affects behavior vs appearance?',
      answer:
        'Ask "What would change if this line were removed?" If structure/content disappears → HTML/structure; if styling changes/disappears → CSS; if behavior stops on events/state updates → JavaScript/behavior.',
    },
    {
      day: 5,
      ask: 'Give two reasons to never paste a real API key into an AI chat, and one safe alternative.',
      answer:
        'Secrets in `.env` can grant access to accounts/services and chats may be stored/exposed; **never commit real secrets**. Use **placeholders** (e.g. `API_KEY=your_api_key_here`) and describe issues without revealing real values.',
    },
  ],
  checks: [
    { day: 1, text: 'Trace a URL from DNS through request/response and rendering' },
    { day: 2, text: 'Explain frontend/backend/database and trace a user action across them' },
    { day: 3, text: 'Tell HTML/CSS/JavaScript apart and say what each does' },
    { day: 4, text: 'Use `cd`/`ls`/`mkdir`, read a simple error, and recover safely' },
    {
      day: 5,
      text: 'Read a project tree and say what belongs where (including private vs generated)',
    },
    {
      day: 6,
      text: 'Read an unfamiliar file: identify purpose, track inputs/state/outputs, follow events/calls, use "remove this line" test',
    },
  ],
};
