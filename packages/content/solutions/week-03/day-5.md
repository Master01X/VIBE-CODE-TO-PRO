# Worked solution: Week 3 · Day 5: APIs — What They Are and How to Make a Safe, Simple Request

This practice asks you to label a placeholder request, read a placeholder response, and describe safe API habits. All endpoints and credentials below remain fictional and require no network call.

## Exercise 1: Label the parts

The HTTP method is `GET`. This request is asking to read product data, not create or change anything.

The endpoint, meaning the base address plus path, is `https://api.example-placeholder.com/v1/products`. The host is `api.example-placeholder.com`.

There are two query parameters:

- `category=demo` asks for products in the demo category.
- `limit=2` asks for up to two products.

The headers include:

- `Host: api.example-placeholder.com`, identifying the placeholder server.
- `Accept: application/json`, saying JSON is preferred in the response.
- `Authorization: Bearer YOUR_API_KEY_PLACEHOLDER`, showing where a credential would go if authentication were required.

There is no JSON body. `GET` reads a resource, and this placeholder request sends its choices through the URL and headers instead.

## Exercise 2: Read a response

Status `200 OK` means the request succeeded and the API returned the requested representation. It does not prove that the data is the real inventory or that every future request will succeed.

The JSON body contains a `products` array with two objects. Each object has an `id` and `name`: Demo Pen and Demo Notebook. It also contains `count: 2`.

This is a believable response to a product `GET` request limited to two items. It gives the count and the matching records in a consistent format.

In one sentence: "The API returned two example product records successfully as a JSON body."

## Exercise 3: Safety plan

A real API key would go in the required header or secure request configuration. A common placeholder for a bearer token is `Authorization: Bearer YOUR_API_KEY_PLACEHOLDER`. It must never be committed or pasted into chat because anyone who receives it may be able to use the associated account or permissions.

Because the task only reads public product names, the preferred scope is read-only access for product or catalog data. It should not include write, delete or account-management permissions.

If a request returns `429 Too Many Requests`, stop and back off. Wait for a reasonable time or the value in a `Retry-After` header if one is provided. Do not immediately repeat the request or build a tight retry loop.

For errors, `404 Not Found` means the URL or resource may be wrong, so the request's endpoint and parameters should be checked before a later retry. `401 Unauthorized` means credentials are missing or invalid, so the authentication setup should be checked without exposing the real key.

Never paste a real API key or token into chat, source code, screenshots or commits. A private user record or real personal URL should also stay out of shared notes and examples.

## Exercise 4: Design a safe request

Plan this fake read-only call:

- Endpoint: `https://api.example-placeholder.com/v1/habits`
- Method: `GET`
- Resource: a demo list of habit summaries
- Query: `limit=2`, to request no more than two records
- Headers: `Accept: application/json`; no authorization is needed for this fictional public catalog

A possible response is:

```json
{ "habits": [{ "id": "habit_1", "title": "Read" }], "count": 1 }
```

The likely status code is `200 OK`. This plan is read-only and contains no real server, credential or network call.

## What a strong answer shows

- Method, endpoint, query parameters, headers and body are labelled correctly.
- The response is read as JSON with a clear status meaning.
- Key handling, minimum permissions and rate limits are treated as safety issues.
- Error responses lead to diagnosis rather than repeated retries.
- The designed request stays fictional and read-only.
