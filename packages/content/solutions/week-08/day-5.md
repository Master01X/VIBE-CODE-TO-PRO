# Worked solution: Week 8 · Day 5: Payments Basics — Hosted Checkout, Webhooks, and Test Mode

This exercise maps a fictional payment flow and its safety rules without using a payment service. This is one good paper solution; your example can differ as long as a trusted server-side event, not the browser, confirms payment.

## Part A: Map a fictional payment flow (15 min)

I choose Sticker Shop, a fictional app selling a digital sticker pack for 5.00 USD. In test mode, the app creates fictional order `order_demo_2041` with a pending status. The customer is sent to hosted checkout, where the provider-controlled experience collects payment details; Sticker Shop never asks for or handles raw card numbers or security codes.

After checkout, the browser may return to Sticker Shop and display “Payment processing.” That return is informational only and is not proof of payment. The trusted path is a server-side provider event, represented here as fictional event `evt_demo_7104`. The server verifies the event’s trust, associates it with `order_demo_2041`, and checks the current order state. If the event confirms success and the order has not already been fulfilled, the server marks it paid and grants the sticker pack once. This map includes the order, test environment, hosted checkout, browser return, trusted confirmation, and fulfillment. It uses no real provider or network call.

## Part B: Handle duplicates and delays (10 min)

If `evt_demo_7104` arrives again, the server checks its recorded event ID or the order’s current state. Because that event has already been processed and the order fulfilled, it makes no second fulfillment. The desired behavior is idempotent: repeating the same trusted outcome has no extra effect. If a different event arrives for the same order, the server still evaluates it against the current trusted state and defined rules rather than assuming it is safe to apply.

If no final trusted event arrives right away, the order remains pending or processing. Sticker Shop tells the customer that confirmation is not yet available and avoids claiming success or failure based only on the browser. The server waits for a verified event or follows an approved status-check process; it does not fulfill early and does not prematurely fail a delayed order. These branches prevent double fulfillment and avoid relying on a client-only signal. All identifiers in this paper example are invented.

## Part C: Payment-safety and privacy checklist (10 min)

- Never collect or handle raw card numbers or security codes; hosted checkout handles that information.
- Never log payment secrets, signing material, tokens, or secret-bearing URLs.
- Confirm payment status from trusted, verified server-side provider events, not from a browser return.
- Use test mode for practice and keep test and live environments clearly separated before any real launch.
- This exercise uses fictional values only: no real provider, credentials, card data, account, or network call.

If someone asks me to paste a secret or card detail into chat, I refuse and explain that we can discuss the flow with placeholders instead. Example logs can record a fictional event ID and a status category, but not a credential or card value. Before launch, a teammate would review that the order-state handling prevents duplicate fulfillment and that the core app does not treat an unverified signal as a payment. This is a checklist for safe planning, not approval to configure a real payment system.

## What a strong answer shows

- Hosted checkout, not the app, receives card details.
- Browser return is not treated as proof; verified server-side events confirm status.
- Duplicate events cannot fulfill the same order twice.
- Delayed events keep the order in a truthful pending state.
- The checklist excludes secrets, real payment data, providers, and network activity.
