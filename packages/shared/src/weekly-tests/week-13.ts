import { ask, defineWeeklyTest, task } from './define.js';

export const week13 = defineWeeklyTest({
  week: 13,
  choose: [
    {
      label: 'Keys that link tables',
      lessonIds: ['week-8-day-1'],
      questions: [
        ask(
          'A vet app has the tables pets and visits. One pet can have many visits. Where does the link belong?',
          'In visits: each row holds the ID of the pet it is for.',
          [
            'In pets: one column holds a list of all the visit IDs.',
            'In both: each table keeps a full copy of the other one.',
            'In neither: the pet’s name in visits is link enough.',
          ],
        ),
        ask(
          'What makes a good primary key for a table of customers?',
          'A number that the database gives to each new customer.',
          [
            'The full name, because customers always know it by heart.',
            'The city, because most customers stay in one place.',
            'The sign-up date, because it never changes later on.',
          ],
        ),
        ask(
          'In a table of orders, the column customer_id refers to a row in customers. What is it good for?',
          'It finds the customer of an order without copied details.',
          [
            'It shows how many customers the shop can serve in a day.',
            'It keeps the orders sorted from the newest to the oldest.',
            'It gives each order its own number that is used only once.',
          ],
        ),
      ],
    },
    {
      label: 'From a question to a query',
      lessonIds: ['week-8-day-1'],
      questions: [
        ask(
          'The table invoices has the columns due_on and paid_on. paid_on is empty until the money arrives. Which rows are late today?',
          'paid_on is empty, and due_on is before today.',
          [
            'paid_on is filled, and due_on is before today.',
            'paid_on is empty, and due_on is after today.',
            'paid_on is filled, and due_on is after today.',
          ],
        ),
        ask(
          'The table rooms has the columns floor, beds and status (“free” or “taken”). Which rows suit a family of four tonight?',
          'status is “free”, and beds is 4 or more.',
          [
            'status is “taken”, and beds is 4 or more.',
            'status is “free”, and floor is 4 or more.',
            'status is “free”, and beds is less than 4.',
          ],
        ),
        ask(
          'The table requests has the columns opened_on and closed_on (empty while open). Which rows have been waiting for over a week?',
          'closed_on is empty, and opened_on is over a week ago.',
          [
            'closed_on is filled, and opened_on is over a week ago.',
            'closed_on is empty, and opened_on is within this week.',
            'closed_on is over a week ago, and opened_on is empty.',
          ],
        ),
      ],
    },
    {
      label: 'Safe seed data',
      lessonIds: ['week-8-day-1'],
      questions: [
        ask(
          'You want to try your new invoice page. Which data do you load into the test database?',
          'Invented customers with a paid, an open and a late invoice.',
          [
            'A copy of last month’s real customers and their invoices.',
            'Real customers, but with only their first names visible.',
            'Real customers who wrote to you that they like the app.',
          ],
        ),
        ask(
          'What makes seed data useful for testing a booking calendar?',
          'It holds made-up bookings for each case you want to check.',
          [
            'It holds real bookings, so that the test feels like real use.',
            'It holds one booking many times over, so the page looks full.',
            'It holds only bookings without problems, so the test passes.',
          ],
        ),
        ask(
          'A teammate fills the test database of a clinic app with real patient records. What is the main problem?',
          'Private health data now sits in a less protected place.',
          [
            'Real records are too old to show how the app works today.',
            'The test database gets slower with each of the real names.',
            'Real records make the migrations run in the wrong order.',
          ],
        ),
      ],
    },
    {
      label: 'Signed in, or also allowed?',
      lessonIds: ['week-8-day-2', 'week-8-day-3'],
      questions: [
        ask(
          'Tom is signed in and opens the payslip of a colleague. The app shows it. Which check is missing?',
          'Authorization: may Tom read this one payslip?',
          [
            'Authentication: is it really Tom who signed in?',
            'Validation: did Tom type the address correctly?',
            'Session: has Tom been signed in for long enough?',
          ],
        ),
        ask(
          'Which of these is an authentication check?',
          'The app confirms that the password fits the account.',
          [
            'The app confirms that only admins can open the reports.',
            'The app confirms that the invoice belongs to this user.',
            'The app confirms that members may change this one page.',
          ],
        ),
        ask(
          'Mira signs in with the right password. Then she reads “You may only view this page” when she tries to edit it. What happened?',
          'Authentication worked, and authorization refused the edit.',
          [
            'Authorization worked, and authentication refused the edit.',
            'Both of them failed, so her password must be out of date.',
            'Neither of them ran, so the page has lost its connection.',
          ],
        ),
      ],
    },
    {
      label: 'What a session does',
      lessonIds: ['week-8-day-2'],
      questions: [
        ask(
          'Why can you open ten pages of a web shop after signing in only once?',
          'A session lets the app recognise you for a while.',
          [
            'The shop shows you a copy of each page it made before.',
            'The shop turns off its checks after your first visit.',
            'Each page quietly creates a new account for you.',
          ],
        ),
        ask(
          'Your session has expired, and you click on “My orders”. What should the app do?',
          'Ask you to sign in again, then show your orders.',
          [
            'Show the orders, because you signed in earlier.',
            'Delete the account, because the session is over.',
            'Show an empty list, as if you had never ordered.',
          ],
        ),
        ask(
          'A laptop is stolen while its owner is still signed in to your app. What protects the account best?',
          'Ending the open sessions, so that the thief must sign in.',
          [
            'Changing the display name, so that the thief gets confused.',
            'Hiding the account page, so that the thief cannot find it.',
            'Making sessions endless, so that the owner keeps access too.',
          ],
        ),
      ],
    },
    {
      label: 'Personal data you really need',
      lessonIds: ['week-8-day-2'],
      questions: [
        ask(
          'A quiz app needs accounts only to save scores. What should the sign-up form ask for?',
          'An email address, to sign in and to recover the account.',
          [
            'An email address and a birthday, to send a nice greeting.',
            'An email address and a phone number, in case of later use.',
            'An email address, a street and an age, as big sites do.',
          ],
        ),
        ask(
          'Your form has a field for the date of birth, and no feature uses it. What do you do?',
          'Remove the field, because data you lack cannot leak.',
          [
            'Keep the field, because you may find a use for it one day.',
            'Keep the field, but show it in a smaller text size.',
            'Make it required, so that the data is at least complete.',
          ],
        ),
        ask(
          'Which reason to collect a phone number is a good one?',
          'The courier calls the customer when the parcel arrives.',
          [
            'Other shops ask for it too, so customers will expect it.',
            'The number could be useful if you start selling by phone.',
            'The form looks more serious with one more field to fill in.',
          ],
        ),
      ],
    },
    {
      label: 'Roles and least privilege',
      lessonIds: ['week-8-day-3'],
      questions: [
        ask(
          'A helper answers questions about delivery dates. Which access fits this job?',
          'Reading the status of orders, and nothing beyond that.',
          [
            'Reading and changing all orders, to save time later on.',
            'The same access as the owner, as the helper is trusted.',
            'Reading all customer data, as any of it might be useful.',
          ],
        ),
        ask(
          'A report shows the number of sales per day. What should its database access allow?',
          'Reading the sales table, and only the fields it counts.',
          [
            'Reading and writing all tables, in case the report grows.',
            'Reading all tables, because a report changes nothing.',
            'Writing to the sales table, so that it can fix mistakes.',
          ],
        ),
        ask(
          'What does “least privilege” protect you from?',
          'One stolen account or mistake reaching all of your data.',
          [
            'Users who forget their password and cannot get back in.',
            'Pages that load slowly when many people are signed in.',
            'Visitors who leave because they dislike how a page looks.',
          ],
        ),
      ],
    },
    {
      label: 'Limits and allowed file types',
      lessonIds: ['week-8-day-4'],
      questions: [
        ask(
          'Your app accepts profile photos. Which rule is the safest one?',
          'Accept JPEG and PNG up to 5 MB, and refuse all else.',
          [
            'Refuse EXE and ZIP files, and accept all other types.',
            'Accept all types up to 5 MB, and check them once a week.',
            'Accept JPEG and PNG of any size, as images do no harm.',
          ],
        ),
        ask(
          'Why is a list of allowed file types safer than a list of forbidden ones?',
          'It also refuses the types that nobody thought of.',
          [
            'It takes up less space in the database of the app.',
            'It proves that each accepted file is free of viruses.',
            'It lets users send a new type before you know of it.',
          ],
        ),
        ask(
          'A user uploads an 80 MB photo, and your limit is 5 MB. What should the app do?',
          'Refuse it, and say which size is allowed.',
          [
            'Refuse it, and leave the screen unchanged.',
            'Accept it, and warn the user to be careful.',
            'Accept it, and raise the limit for everyone.',
          ],
        ),
      ],
    },
    {
      label: 'Names and types of uploaded files',
      lessonIds: ['week-8-day-4'],
      questions: [
        ask(
          'A user uploads “../../invoice (final).pdf”. Under which name should the server store it?',
          'Under a random ID that the server makes itself.',
          [
            'Under the same name, so that the user finds it.',
            'Under the same name, with the date put after it.',
            'Under the user’s email, followed by the file name.',
          ],
        ),
        ask(
          'The browser says that an uploaded file is “image/png”. How should your server treat this?',
          'As a claim: it checks the file before accepting it.',
          [
            'As proof: the browser has already looked inside the file.',
            'As an order: it must store the file as a PNG image.',
            'As an error: browsers should never name a file type.',
          ],
        ),
        ask(
          'Two users both upload a file called “cv.pdf”. What prevents one file from replacing the other?',
          'The server gives each stored file its own unique ID.',
          [
            'The server stores the files in the order they arrive.',
            'The server writes the name “cv.pdf” in small letters.',
            'The server trusts the type that the browser has sent.',
          ],
        ),
      ],
    },
    {
      label: 'Private and public files',
      lessonIds: ['week-8-day-4'],
      questions: [
        ask(
          'An app stores scans of rental contracts. Where do they belong?',
          'In private storage, with a check on each download.',
          [
            'In public storage, under a link that is hard to guess.',
            'In public storage, as only tenants know the website.',
            'In private storage, open to each signed-in tenant.',
          ],
        ),
        ask(
          'Someone forwards the link to a private medical letter. What should happen when a stranger opens it?',
          'The server refuses, as the stranger has no permission.',
          [
            'The letter opens, as the link itself is the permission.',
            'The letter opens, but only the first page can be read.',
            'The server refuses, and tells the stranger who owns it.',
          ],
        ),
        ask(
          'Which of these files fits best in public storage?',
          'The logo that appears on your home page.',
          [
            'The receipt that a customer can download.',
            'The photo that a user has sent to support.',
            'The list of all members in a private club.',
          ],
        ),
      ],
    },
    {
      label: 'Test mode and live mode',
      lessonIds: ['week-8-day-5'],
      questions: [
        ask(
          'Your checkout has never run before. How do you try it for the first time?',
          'In test mode, with the test keys and no real money.',
          [
            'In live mode, with your own card and a small amount.',
            'In live mode, at night, when no customers are online.',
            'In test mode, with the live keys from the real shop.',
          ],
        ),
        ask(
          'Why do test mode and live mode need separate keys and clear labels?',
          'So nobody charges real cards during a test by mistake.',
          [
            'So the test payments reach your bank account sooner.',
            'So customers can choose the mode that they like better.',
            'So the payment page can load faster in both of the modes.',
          ],
        ),
        ask(
          'An order was paid in test mode. What does that show?',
          'Your flow can handle a payment, but no money has moved.',
          [
            'The customer has paid, so you can now ship the order.',
            'The customer’s bank has checked and accepted the card.',
            'The live keys are correct, so you can launch right away.',
          ],
        ),
      ],
    },
    {
      label: 'Transactional or marketing message',
      lessonIds: ['week-8-day-6'],
      questions: [
        ask(
          'Which of these messages is transactional?',
          '“Your table for Friday at 19:00 is confirmed.”',
          [
            '“New menu: come and try our summer dishes.”',
            '“We miss you! Book again and save 10 percent.”',
            '“Five tips for a perfect dinner with friends.”',
          ],
        ),
        ask(
          'A user has unsubscribed from all your marketing. Which mail may you still send her?',
          'The receipt for the order that she has just placed.',
          [
            'The newsletter, but only once a month from now on.',
            'A sale offer, because it is no part of the newsletter.',
            'An invitation to try the new paid plan for a week.',
          ],
        ),
        ask(
          'A user set quiet hours from 22:00 to 7:00. Which message should still go out at 23:00?',
          '“Someone signed in to your account from a new device.”',
          [
            '“Your weekly summary of saved recipes is now ready.”',
            '“Tonight only: premium membership at half the price.”',
            '“Three of your friends have joined the app this week.”',
          ],
        ),
      ],
    },
  ],
  write: [
    {
      label: 'Why you never build your own login',
      lessonIds: ['week-8-day-2'],
      tasks: [
        task(
          'A friend wrote his own login with a password table in one evening. Name three things that can go wrong, and say what he should use instead.',
          'Three of: passwords stored readable or badly hashed; no protection against guessing; sessions that never end or can be stolen; an unsafe password reset; no updates when new attacks appear. Other real security problems count. Instead: a proven, maintained authentication provider or library. Each of the four pieces is worth a quarter.',
        ),
        task(
          'What does an authentication provider take over from you? Name three jobs. Then name one job that stays yours.',
          'Three of: storing passwords safely, checking the login, protection against guessing, sessions, password reset, security updates. Still yours: any one of deciding who may see what (authorization), keeping keys secret, setting it up as its docs say, asking only for needed data. Each of the four pieces is worth a quarter.',
        ),
        task(
          'An AI offers: “I’ll write a login system for you, with no outside help.” Give three reasons to say no, and write what you ask for instead.',
          'Three reasons, such as: password storage is easy to get wrong; guessing attacks; session mistakes; unsafe resets; nobody keeps it up to date; a fault stays hidden because the demo works. The request asks for a proven, maintained provider or library. Each of the four pieces is worth a quarter.',
        ),
      ],
    },
    {
      label: 'A safe password reset',
      lessonIds: ['week-8-day-2'],
      tasks: [
        task(
          'Describe a safe password reset, from “I forgot my password” to being signed in again. Give at least four steps in order, and write the message that the app shows after the request.',
          'Steps: the user enters the address; the app shows a neutral message (“If an account matches, we’ll send instructions”); the provider sends a time-limited link or code to the known contact; the user sets a new password; signs in again, old sessions may end. Four steps in order are worth 70, the neutral message 30. Mailing a password is a serious fault: at most 50.',
        ),
        task(
          'A reset page says: “No account found for this address.” Explain the danger, write a better message, and name two more things a safe reset needs.',
          'Danger: strangers can find out who has an account. Better: the same neutral message for everybody, such as “If an account matches, we’ll send instructions”. Two of: a link or code that expires or works once, sent to the known contact, run by a proven provider, a limit on attempts, old sessions ended. Each of the four pieces is worth a quarter.',
        ),
        task(
          'A shop asks “What is your pet’s name?” and then mails you your old password. Explain two faults, and describe a safer way in three steps.',
          'Two of: others can guess or find the answer; a password in a mail can be read by others; if the old password can be sent, it is stored in a readable form. Safer: ask for the address with a neutral reply, send a time-limited link to the known contact (by a provider), user sets a new password. Each fault is worth 25, the safer way 50.',
        ),
      ],
    },
    {
      label: 'The server checks each request',
      lessonIds: ['week-8-day-3'],
      tasks: [
        task(
          'Why is it no protection to hide a button? Say what a person can still do, and name three things the server must find out before it carries out a request.',
          'The person can send the request directly, use an old link or change the page. The server finds out who is asking, which action on which record is wanted, and whether a rule (owner or role) allows it; if none does, it refuses. The reason is worth 40, each of the three things 20. Action and record may count as two things; “refuse by default” counts too.',
        ),
        task(
          'A signed-in user asks for a record by its number. Describe what the server does step by step, also if no rule fits, and what the refusal may say.',
          'Steps: confirm who it is; find the record and the wanted action; check owner or role with its own data; refuse if no rule clearly allows it; else return only what this user may see. The refusal is short and says nothing about the owner, the record or the rule, such as “You do not have access to this item”. Steps are worth 50, refusing by default 25, the message 25.',
        ),
        task(
          'A colleague says: “Users only see links to their own orders, so we are safe.” Explain the mistake, name three kinds of request that need a check, and write a safe refusal.',
          'Mistake: anybody can change the address or send a request without the page, so the server must check. Three of: read, list or search, create, change, delete, export or download, background jobs. Refusal: short, without owner, record details or rule, such as “You do not have access to this item”. The mistake is worth 40, the requests 30, the refusal 30.',
        ),
      ],
    },
    {
      label: 'Card data and the hosted checkout',
      lessonIds: ['week-8-day-5'],
      tasks: [
        task(
          'Explain how a hosted checkout works and who gets to see the card number. Then name two facts about the order that your own app may store.',
          'The app sends the customer to a payment page (or embedded form) run by the provider; the customer enters the card there. Only the provider gets the card number, your app never does. The app may store two of: order ID, amount, currency, product, payment status, provider’s reference, or another order fact without the full card number or code. How it works, who sees the card, and the two facts are worth a third each.',
        ),
        task(
          'A customer sends you her card number and security code in a chat, because she finds that easier. Name three things you do, and explain why.',
          'Three of: do not use it or type it in for her; do not copy or store it; delete or hide the message; tell her to use the hosted checkout; advise her to watch or replace the card. Why: card data in your chats or logs can be stolen and used for fraud, and only the provider should handle it. Each action is worth 25, the reason 25. Taking the payment with it: at most 30.',
        ),
        task(
          'A shop owner wants his own card form, “because it looks nicer”. Give two risks, say what a hosted checkout does instead, and what the shop still does itself.',
          'Two of: card data can be stolen from his server or logs, fraud and loss for customers, strict security rules and legal duty, loss of trust. Hosted checkout: the provider’s page takes the card, the shop never touches it. The shop still does one of: create the order, set the price, record the payment status, deliver. Each of the four pieces is worth a quarter.',
        ),
      ],
    },
  ],
  solve: {
    topics: [
      { label: 'Review a migration', lessonIds: ['week-8-day-1'] },
      { label: 'Write clear access rules', lessonIds: ['week-8-day-3'] },
      { label: 'Handle payment events', lessonIds: ['week-8-day-5'] },
      { label: 'Send messages without spam or leaks', lessonIds: ['week-8-day-6'] },
    ],
    problems: [
      {
        title: 'The pottery classes',
        story:
          'Linh sells places in pottery classes in Hanoi. Her app is live and has 40 classes and 340 bookings.',
        material: [
          {
            heading: 'The migration the AI proposes',
            lines: [
              '1. Add the column “level” to classes. It is required and has no default value.',
              '2. In bookings, delete the column “phone” and add an empty column “contact_phone”.',
            ],
          },
          {
            heading: 'Access today',
            lines: [
              'A customer sees links to her own bookings. The address /bookings/212 opens for any customer.',
              'Teachers may change each class, also the prices and the classes of other teachers.',
            ],
          },
          {
            heading: 'Server log',
            lines: [
              '10:02 Browser opens /thanks?order=88. Server sets order 88 to “paid” and books the place.',
              '10:03 Signed event ev-5: payment failed for order 88. Server ignores it.',
              '10:05 Mail service is busy. Server sends “Place booked” 6 times in 10 seconds. All 6 arrive.',
              '10:07 Log entry: “Reset mail to customer 17”, followed by her complete reset link.',
            ],
          },
        ],
        tasks: [
          task(
            'What would each of the two changes do to the data that already exists? Write a safer version of both, and name one thing Linh does before she runs them.',
            'Change 1: the 40 classes have no level, so it fails or they become invalid; give a default, or add it as optional and fill it first. Change 2: the 340 phone numbers are lost; rename the column, or copy the data before deleting. Before: a backup, or a test on sample data. Each change with its repair is worth 40, the step before 20.',
          ),
          task(
            'Write new access rules for customers and for teachers: what may each of them read and change? Say where the check for /bookings/212 must run.',
            'Customers read (and perhaps cancel) only their own bookings. Teachers change only their own classes, and prices only if there is a clear reason; they see only the bookings they need. The server checks on each request that booking 212 belongs to the person asking. Customers, teachers and the server check are worth a third each. Only hiding links: at most 40.',
          ),
          task(
            'Look at 10:02 and 10:03. Name the server’s two mistakes, and say which status order 88 should have at each of the two moments.',
            'Mistake 1: the browser’s return is no proof of payment; at 10:02 the order stays pending and no place is firmly booked. Mistake 2: a signed event is the trusted source, so it must be used; at 10:03 the order becomes failed or unpaid and the place is free again. Each mistake with its status is worth half.',
          ),
          task(
            'Explain what went wrong with the messages at 10:05 and 10:07. Write one rule for trying again and one rule for the log.',
            '10:05: it tried again at once, without noticing that mails had gone out. The rule must stop such repeats: an ID per message and a check whether it was sent, or longer waits with a maximum. 10:07: anyone who reads the log can use the reset link. Rule: log only event, ID, time and status, no links or secrets. Each moment with its rule is worth half.',
          ),
        ],
      },
      {
        title: 'The courier in Accra',
        story:
          'Kofi runs a small courier app in Accra. It is live and has 900 parcels. Customers pay online.',
        material: [
          {
            heading: 'The migration the AI proposes',
            lines: [
              '1. Change “weight_kg” in parcels to whole numbers. Values today: 0.4, 2.5, 1.2 and so on.',
              '2. Make “email” in customers unique. Today, some families share one address.',
            ],
          },
          {
            heading: 'Access today',
            lines: [
              'Drivers may read and change all parcels, prices and customers, “to keep it simple”.',
              'The button “Change price” is hidden from customers. The server only asks: signed in?',
            ],
          },
          {
            heading: 'Server log',
            lines: [
              '09:15 Event e-31, no signature: “paid, parcel 702”. Server sets 702 to “paid”.',
              '09:20 Signed event e-32: paid, parcel 655. Server books a pickup. 09:21 e-32 again, second pickup.',
              '09:22 “Pickup booked” mail fails: this address does not exist. 40 more tries by 10:02.',
              '09:30 Log entry: “Mail sent”, followed by the customer’s name, street, phone and full text.',
            ],
          },
        ],
        tasks: [
          task(
            'What would each of the two changes do to the data that already exists? Suggest a safer way for both, and name one thing Kofi does before any change.',
            'Change 1: weights are rounded or cut, so 0.4 may become 0, and the exact values are lost; keep decimals or store grams. Change 2: it fails because of the shared addresses; clear them up with the customers first, or drop the rule. Before: a backup, or a test on sample data. Each change with its safer way is worth 40, the step before 20.',
          ),
          task(
            'Write new access rules for drivers and for customers: what may each of them read and change? Say what the server must check when a price is changed.',
            'Drivers read only the parcels given to them, with what they need to deliver, and change only the delivery status; no prices. Customers see only their own parcels and change no prices. The server checks the role on each request, not only the sign-in, and refuses otherwise. Drivers, customers and the server check are worth a third each.',
          ),
          task(
            'Look at events e-31 and e-32. Name the server’s mistake with each one, and say what it should do instead.',
            'e-31: without a valid signature nobody knows who sent it, so it must not change anything; parcel 702 stays as it was (pending) until a trusted event comes. e-32: the same event was handled twice; the server stores the event ID or checks the order status, and ignores the repeat, so there is one pickup. Each event with mistake and repair is worth half.',
          ),
          task(
            'Explain what went wrong with the messages at 09:22 and 09:30. Write one rule for failed mails and one rule for the log.',
            '09:22: an address that does not exist is a permanent failure, so trying again is useless and looks like spam. Rule: stop at once and mark it for a person or ask for a new address; only temporary failures are tried again, with a limit. 09:30: personal data does not belong in the log. Rule: log only an ID, type, time and status. Each moment with its rule is worth half.',
          ),
        ],
      },
      {
        title: 'Cameras for rent',
        story:
          'Ines rents out cameras in Lisbon. Her app is live and has 210 rentals. 14 cameras are still with customers.',
        material: [
          {
            heading: 'The migration the AI proposes',
            lines: [
              '1. Make the column “returned_on” in rentals required.',
              '2. Cut “damage_notes” to 40 characters. Many notes today have 100 to 300.',
            ],
          },
          {
            heading: 'Access today',
            lines: [
              'Desk helpers hand out cameras. They may read everything, also the customers’ ID photos.',
              'A customer who opens the rental of another one reads: “Rental 41 belongs to Marta Reis.”',
            ],
          },
          {
            heading: 'Server log',
            lines: [
              '14:05 Rental 41: no payment event for 5 minutes. Server sets it to “failed”.',
              '14:12 Signed event r-9: paid, rental 41. It arrives twice. Server creates two new rentals.',
              '14:20 “Rental paid” mail goes out. The server restarts and sends the same mail again.',
              '03:00 “Lenses 20% off!” goes to all 600 customers. It has no link to stop such mails.',
            ],
          },
        ],
        tasks: [
          task(
            'What would each of the two changes do to the data that already exists? Suggest a safer way for both, and name one thing Ines does before any change.',
            'Change 1: 14 open rentals have no return date, so it fails or somebody enters false dates; the column must stay optional, as empty means “not back yet”. Change 2: long notes are cut and the text is lost (or the change fails); keep the length, or put a short summary in a new column. Before: a backup, or a test on sample data. Each change with its safer way is worth 40, the step before 20.',
          ),
          task(
            'Write new access rules for desk helpers and for customers: what may each of them read? Then write a better message for a customer who opens the wrong rental.',
            'Helpers read what they need to hand out a camera (rental, camera, name), but no ID photos unless a clear reason is given. Customers read only their own rentals, checked for each request. The message does not name the owner or confirm the rental, such as “You do not have access to this page”. Helpers, customers and message are worth a third each.',
          ),
          task(
            'Look at 14:05 and 14:12. Name the server’s mistake at each moment, and say what it should do instead with rental 41.',
            '14:05: a late event is no failed payment; the rental stays pending and the customer sees “payment is being processed”. 14:12: the repeated event was handled twice; the server stores the ID r-9 or checks the status, sets the existing rental 41 to paid once, and ignores the repeat. Each moment with mistake and repair is worth half.',
          ),
          task(
            'Explain what went wrong with the messages at 14:20 and 03:00. Write one rule that prevents the second “Rental paid” mail and one for offers.',
            '14:20: the server did not remember that the mail was sent. Rule: give each message an ID, save its status, and check it before sending. 03:00: this is marketing, sent at night, to people who may not have agreed, with no way to stop it. The rule repairs at least one of these faults: consent, an unsubscribe link, or daytime only. Each moment with its rule is worth half.',
          ),
        ],
      },
    ],
  },
});
