# Week 2 · Day 1: How the Internet Works

**Study time:** ~1.5 hrs  |  **Reading:** ~45 min  |  **Practice:** ~40 min  |  **Quiz + notes:** ~15 min

## What you'll learn today
- What happens between typing a web address and seeing a page
- What a browser, a server, a request and a response are
- The parts of a web address (URL) and what each part means
- How DNS turns a name like `example.org` into an internet address
- What HTTP is, and how a request travels and a response comes back
- What the status codes 200, 404 and 500 mean

---

## 1. The big idea: a letter finds its way across the internet

Imagine you type this into your browser's address bar and press Enter:

```
https://example.org/habits/today
```

A moment later, a page appears showing your habit list. It feels like magic, but it's a chain of ordinary steps, and by the end of this lesson you'll be able to trace every one of them.

Think of it like sending a letter. You write an address on the envelope, the postal system figures out where that address is, carries the letter there, and someone sends a letter back. On the internet:

- **Your browser** is the program on your computer that writes and sends the letter, then reads the reply.
- **A server** is another computer, somewhere else in the world, that waits for letters and sends replies. It "serves" web pages.
- **A request** is the letter your browser sends asking for a page.
- **A response** is the letter the server sends back.

The page you see was not sitting inside your browser. Your browser fetched it from a server, one request at a time.

## 2. Take the address apart: the parts of a URL

`https://example.org/habits/today` is a **URL** (Uniform Resource Locator): the full address of a page on the internet. Each piece means something:

| Part | Example | Meaning |
|------|---------|---------|
| Scheme | `https` | The "language" the browser and server use to talk. `https` is HTTP with encryption, so no one can read the request or response in the middle. |
| Host (domain name) | `example.org` | The name of the server that owns the page. |
| Path | `/habits/today` | Which page or resource on that server, like a folder path. |
| Query | `?view=list` | Extra options sent to the server, starting with `?`. |
| Fragment | `#top` | A spot within the page, starting with `#`. The browser handles this locally; it isn't sent to the server. |

A URL doesn't have to use every part. `https://example.org` is a complete URL with just a scheme and a host.

**Defined before use:** A **domain name** is the human-readable name of a server (`example.org`). Computers don't actually find each other by name — they use numbers, which brings us to DNS next.

## 3. DNS: the internet's phone book

Your browser knows you want `example.org`, but it can't send a request to a name. It needs an **IP address**: a number that identifies a specific computer on the internet. (An **IP address** is a numerical address for a device on a network.)

**DNS** (Domain Name System) is the service that translates a domain name into an IP address. Think of it as the internet's phone book: you look up a name, and it gives you the number.

Here is what happens when you press Enter:

1. The browser checks its own memory (cache) to see if it already knows `example.org`'s address.
2. If not, it asks your operating system, which checks its own cache and a small local file called the hosts file.
3. If still not found, your computer asks a **DNS resolver** — usually run by your internet provider — to look it up.
4. The resolver asks a chain of servers: the root servers, the servers for `.org`, and finally the authoritative server for `example.org`, which knows the answer.
5. The resolver hands an IP address back to your browser.

`example.org` is a reserved domain used for documentation and examples, but the address a DNS resolver returns can change over time — it isn't fixed.

Now the browser has an address, so it can open a connection to that server and send its request.

## 4. HTTP: the request and the response

**HTTP** (Hypertext Transfer Protocol) is the standard language browsers and servers use to exchange pages. A conversation in HTTP always has two sides:

- The **client** sends a **request**. Your browser is the client.
- The **server** sends back a **response**.

A request looks like this (simplified):

```
GET /habits/today HTTP/1.1
Host: example.org
```

- `GET` is the **method**: it says "please send me this page." (Other methods exist, like `POST` for sending data, but `GET` is the one you use most while browsing.)
- `/habits/today` is the path from the URL.
- `Host: example.org` is a **header**: a small piece of extra information telling the server which site you want, since one server can host many sites.

The server sends back a response:

```
HTTP/1.1 200 OK
Content-Type: text/html

<!DOCTYPE html>
<html>
  <body>
    <h1>Your habits</h1>
    ...
  </body>
</html>
```

- `HTTP/1.1 200 OK` is the **status line**: the protocol version, a **status code** (`200`), and a short phrase (`OK`).
- `Content-Type: text/html` is another header: extra information about the response (here, that the body is HTML).
- Everything after the blank line is the **body**: the actual page content, written in HTML.

**Defined before use:** **HTML** is the language web pages are written in; the browser reads it and turns it into what you see on screen. That act of turning code into a page is called **rendering**.

**Defined before use:** **HTTPS** is HTTP sent over an encrypted connection, so the request and response can't be read or tampered with on the way. The `s` stands for secure.

## 5. Follow one request all the way through

Putting it together, here is the full journey for `https://example.org/habits/today`:

1. You type the URL and press Enter.
2. The browser splits the URL into scheme, host, path, query and fragment.
3. DNS turns `example.org` into an IP address.
4. The browser opens a connection to that address and sends an HTTP `GET` request for `/habits/today`.
5. The server at that address receives the request, finds (or generates) the page, and sends back an HTTP response with a status code, headers and a body.
6. The browser reads the response and renders the HTML as a page.

Every page element can trigger its own journey: an image, a stylesheet or a script on the page is itself a URL, so the browser repeats steps 3–6 for each one. That's why a single page can involve many requests.

## 6. Status codes: the server's short answer

Every HTTP response begins with a **status code**: a three-digit number that tells the browser, in short form, what happened. The first digit tells you the category:

| Category | Meaning | Example |
|----------|---------|---------|
| 1xx | Information | Rare; the server is still working |
| 2xx | Success | `200 OK` |
| 3xx | Redirection | `301 Moved Permanently` — the page moved elsewhere |
| 4xx | Client error | `404 Not Found` — something wrong with the request |
| 5xx | Server error | `500 Internal Server Error` — something wrong with the server |

Here are the three you'll meet most:

**200 OK** — Success. The server found the page and sent it back. This is what you want to see.

**404 Not Found** — The server worked fine, but it has nothing at that path. You mistyped `/habits/today` as `/habit/today`, or the page was deleted. This is a **client error**: the request was valid, but the address doesn't exist on that server. (A 404 is not your internet being broken; it's the server saying "I'm here, but that page isn't.")

**500 Internal Server Error** — The server received your request but failed while handling it. A bug crashed the server-side code, or the server is overloaded. This is a **server error**: the problem is on the server's side, not yours. You can't fix a 500 by retyping the URL; you can only try again later or tell the site owner.

## 7. What you can tell from a status code

When a page fails to load, the status code tells you where to look:

- `200`: everything worked.
- `404`: check the URL for typos; the page may not exist.
- `500`: wait and retry; the site is having trouble.
- Anything else starting with `4`: probably something about your request (e.g., `403 Forbidden` means you're not allowed to see it).
- Anything starting with `5`: the server is at fault.

You don't need to memorize dozens of codes. You need to remember the three above, and that `2xx` means success, `4xx` means "check your request," and `5xx` means "the server is struggling."

## Key terms (add to your notes)

| Term | Meaning |
|------|---------|
| URL | Uniform Resource Locator: the full address of a page or resource on the internet |
| Scheme | The protocol at the start of a URL (e.g., `https`), the "language" used to fetch the page |
| Host / domain name | The name of the server that owns a page (e.g., `example.org`) |
| Path | The part of a URL after the host that identifies which page or resource (e.g., `/habits/today`) |
| Query string | Extra options sent to the server, starting with `?` |
| Fragment | A pointer to a spot within a page, starting with `#`, handled by the browser |
| IP address | A numerical address that identifies a specific computer on the internet |
| DNS | Domain Name System: translates domain names into IP addresses |
| DNS resolver | A service that performs the DNS lookup on behalf of your browser |
| Client | The program that sends a request (your browser) |
| Server | A computer that waits for requests and sends back responses |
| Request | The message a client sends asking for a page or resource |
| Response | The message a server sends back, with a status code, headers and body |
| HTTP | Hypertext Transfer Protocol: the standard language browsers and servers use to exchange pages |
| HTTPS | HTTP over an encrypted connection |
| Header | A small piece of extra information in a request or response |
| Body | The actual content of an HTTP response, such as HTML |
| Status code | A three-digit number in a response saying what happened (200, 404, 500, …) |
| HTML | The language web pages are written in |
| Rendering | The browser turning HTML into the page you see on screen |

---

## Practice (≈40 min): trace a real request and diagnose status codes

You'll need a web browser (any one) and about fifteen minutes online. The rest can be done offline.

**Task 1: Dissect a URL (10 min)**
Pick a page you actually visit — for example `https://example.org/habits/today` or a real site you use. Write down:
1. The scheme (`http` or `https`)
2. The host / domain name
3. The path
4. Any query string (everything after `?`) — write "none" if there isn't one
5. Any fragment (everything after `#`) — write "none" if there isn't one

Check: can you explain, out loud or in writing, what each piece asks the server for?

**Task 2: Watch a real request and response (15 min)**
1. Open your browser and press `F12` (or right-click any page → Inspect), then open the **Network** tab.
2. Make sure recording is on, then load `https://example.org`.
3. Click the first item in the list (usually the document/page itself). Look at the details panel for:
   - **Request:** the method (`GET`) and the full URL
   - **Response:** the status code (should be `200`) and the content type
4. Now type an address that definitely doesn't exist, for example `https://example.org/no-such-page`, and press Enter. Watch the Network tab. You should see a `404 Not Found` response.
5. Confirm: for the real page, status `200`; for the missing page, status `404`.

If you can't use the Network tab, skip the tool steps and answer Task 3 instead — the concepts are the same.

**Task 3: Diagnose three situations (10 min)**
For each, say what is most likely going on and what you'd do next:

1. You open `https://example.org/habits` and see the page normally. Status code: `200`.
2. You open `https://example.org/habit` (singular, by mistake) and see a "Page not found" screen. Status code: `404`.
3. You open `https://example.org/habits` and see "Internal Server Error." Status code: `500`.

Write one sentence for each: what the code means, whose problem it is (yours, the server's, or nobody's), and your next step.

### Use the HTTP Explorer

1. Open **HTTP Explorer** with the button at the top of this lesson, or from the Spec Pack, and work through three rounds of requests to a pretend API.
2. Predict the status code before you send each request. When you get an error, say whose problem it is and what you would change.

**Check before you finish**
- [ ] You can name the five parts of a URL and give an example of each.
- [ ] You can explain what DNS does in one sentence.
- [ ] You can describe one HTTP request and one HTTP response in your own words.
- [ ] You can say what 200, 404 and 500 mean, and which are errors.

## Quiz (answers at the bottom)

1. You type `https://example.org/habits/today` and press Enter. Name the scheme, host, and path, and explain in one sentence what happens between pressing Enter and the page appearing.
2. What does DNS stand for, and what does it do? Use an analogy.
3. What is the difference between an HTTP request and an HTTP response? Who sends which?
4. What does status code `200 OK` mean?
5. You mistype a URL and the server replies `404 Not Found`. Is your internet broken? Is the server broken? Explain in one sentence.
6. You open a page and see `500 Internal Server Error`. Is this something you can fix by retyping the address? Why or why not?

<details>
<summary>Answers</summary>

1. Scheme: `https`. Host: `example.org`. Path: `/habits/today`. What happens: the browser uses DNS to turn `example.org` into an IP address, opens a connection to that server, sends an HTTP `GET` request for `/habits/today`, and the server replies with an HTTP response whose body the browser renders as a page.
2. DNS is the Domain Name System. It translates a human-readable domain name (like `example.org`) into an IP address — a number that identifies a server — like a phone book that turns a name into a phone number.
3. A request is sent by the client (your browser) asking for a page or resource. A response is sent back by the server, containing a status code, headers and usually a body such as HTML.
4. It means success: the server received the request and sent the page back without problems.
5. No and no. A 404 means the server is working fine but has nothing at that address — usually a typo in the URL or a deleted page. The problem is with the address, not the connection.
6. No. A 500 means the server itself failed while handling the request, so the problem is on the server's side. Retyping the same address won't help; try again later, or contact the site owner.
</details>

---

## Your notes template

```
Today I learned:
-
The one idea I want to remember:
-
Something I'm still unsure about:
-
```

**Tomorrow:** Frontend, backend and database — the three-layer model, explained with a restaurant analogy.