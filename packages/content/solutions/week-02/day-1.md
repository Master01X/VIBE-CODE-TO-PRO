# Worked solution: Week 2 · Day 1: How the Internet Works

This practice asked you to take a web address apart, watch one real request and response in your browser, and explain what three status codes mean. This is one good way to do it, and your own answer can differ.

## Task 1: Dissect a URL

Start with the address the lesson uses: `https://example.org/habits/today`.

- **Scheme:** `https`. This tells the browser to speak HTTP over an encrypted connection, so the request and the reply cannot be read on the way.
- **Host:** `example.org`. This is the name of the server that owns the page. The browser has to look this name up with DNS before it can connect.
- **Path:** `/habits/today`. This asks the server for one specific page, the habit list for today.
- **Query:** none. There is no question mark in this address, so no extra options are being sent.
- **Fragment:** none. There is no hash at the end, so the browser is not being asked to jump to a particular spot on the page.

A richer address shows the last two parts: `https://example.org/habits?view=list#top`. Here the query is `view=list`, which asks the server for the list view of the habits page, and the fragment is `top`, which the browser handles itself by scrolling to the top. The fragment is never sent to the server.

The check the lesson asks for is simple. Say each part as a request: please use encrypted HTTP, to this server, for this page, with these options, and then show me this spot.

## Task 2: Watch a real request and response

Open the page, press F12, and choose the Network tab. With recording on, reload `https://example.org`.

The first row in the list is usually the page document itself. Click it and read the details panel. Under Request you see the method `GET` and the full URL you typed. Under Response you see the status `200` and a content type of `text/html`, which tells the browser the body is a web page.

Now change the address to `https://example.org/no-such-page` and press Enter. The Network tab shows a new row for that address with the status `404`. The body of that response is normally a short "not found" page, not the habit page.

Two things are worth noticing. First, the list usually fills with many rows, not one, because the stylesheet, the images and the scripts are each fetched by their own request. Second, the status code is the server's short answer, and the body is the longer one.

If you cannot use the Network tab, the idea is the same: the browser sends a method and a path, and the server replies with a number that says what happened.

## Task 3: Diagnose three situations

1. **`200` on `/habits`.** The server found the page and sent it back, so nothing is broken. This is nobody's problem and your next step is simply to use the page.
2. **`404` on `/habit`.** The server is running and answered you, but it has no page at that path. The mistake is in the address, so it is your problem to fix: compare the spelling with the link you meant to follow, correct it to `/habits`, and load it again. Your connection is fine.
3. **`500` on `/habits`.** The server received the request and then failed while handling it, for example because of a bug or too much load. It is the server's problem. Retyping the address will not help, because the address was already right. Wait a moment and try once more; if it keeps happening, tell the site owner and use something else in the meantime.

The useful habit is the question behind each answer: is the address wrong, or is the server unwell?

## What a strong answer shows

- You can name the scheme, host, path, query and fragment, and say what each one asks for.
- You can explain DNS as the step that turns a name into the number the browser actually connects to.
- You describe a request as something the browser sends and a response as something the server sends back, with a status code and a body.
- You place `200`, `404` and `500` correctly: success, a problem with the address, a problem on the server.
- Your next step matches the code, rather than reloading blindly or assuming your internet is down.
