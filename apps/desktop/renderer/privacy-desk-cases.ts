import { placeAnswer, type LabCase } from './lab-engine.js';

/**
 * Privacy Desk cases (Week 9 Day 9, "Privacy law and legal basics"). Each case is a fictional app
 * on its way to launch: a data map with rows to repair, an AI-drafted privacy policy to check
 * against that map, a few licences, and a message that lands in the inbox (the twist).
 *
 * General education, not legal advice: the cases stay with the ideas of the lesson and name a
 * legal time limit only where the lesson does. Every app, person and address is invented.
 */

/** What to do with a row of the data map, saved by index. */
export const ROW_CALLS = [
  'Fine as it is',
  'Do not collect it',
  'Keep it, but for a shorter time',
  'Only if the person says yes',
] as const;
/** A sentence of the policy, saved by index. */
export const CLAIM_CALLS = ['It is true', 'It is not true'] as const;
export const LICENCE_CALLS = [
  'Use it, and keep its notice',
  'Get advice first: its terms may reach our own code',
  'Replace it, or get permission',
] as const;

export interface DataRow {
  readonly id: string;
  readonly data: string;
  readonly why: string;
  readonly shared: string;
  readonly kept: string;
  /** Index into ROW_CALLS. */
  readonly call: number;
  readonly reason: string;
  /** What the map says after the repair; only for rows that need one. */
  readonly repaired?: string;
}

export interface PolicyClaim {
  readonly id: string;
  readonly says: string;
  /** For an untrue sentence: the row (or `people`) that shows it. */
  readonly proof?: string;
  readonly reason: string;
}

export interface LicenceItem {
  readonly id: string;
  readonly item: string;
  readonly licence: string;
  /** Index into LICENCE_CALLS. */
  readonly call: number;
  readonly reason: string;
}

export interface InboxStep {
  readonly id: string;
  readonly ask: string;
  readonly options: readonly { readonly text: string; readonly why: string }[];
  readonly best: number;
}

export interface PrivacyCase extends LabCase {
  readonly app: string;
  readonly people: string;
  readonly rows: readonly DataRow[];
  readonly claims: readonly PolicyClaim[];
  readonly licences: readonly LicenceItem[];
  readonly message: { readonly from: string; readonly text: string };
  readonly steps: readonly InboxStep[];
  /** What the learner writes at the end, and an example that works. */
  readonly writeTo: string;
  readonly modelReply: string;
}

export type PrivacyField = 'rows' | 'claims' | 'proofs' | 'licences' | 'steps';

/** One thing to decide. A case is a fixed line of these, shown one at a time. */
export interface PrivacyQuestion {
  readonly field: PrivacyField;
  readonly id: string;
  /** Such as “Data map · 2 of 5”. */
  readonly place: string;
  readonly quote: string;
  readonly ask: string;
  readonly options: readonly string[];
  readonly right: number;
  /** Shown after answering; for inbox steps it depends on the choice. */
  readonly reasons: readonly string[];
}

/** Rows a policy can still be checked against, with who uses the app first. */
export const proofOptions = (item: Pick<PrivacyCase, 'rows'>) => [
  { id: 'people', label: 'Who uses it' },
  ...item.rows.filter(({ call }) => call !== 1).map(({ id, data }) => ({ id, label: data })),
];

export const questionsOf = (item: Omit<PrivacyCase, 'answerKey'>): PrivacyQuestion[] => {
  const proofs = proofOptions(item);
  return [
    ...item.rows.map((row, index): PrivacyQuestion => ({
      field: 'rows',
      id: row.id,
      place: `Data map · ${index + 1} of ${item.rows.length}`,
      quote: `${row.data}. Why: ${row.why} Kept: ${row.kept}`,
      ask: 'What do you do with this row?',
      options: ROW_CALLS,
      right: row.call,
      reasons: [row.reason],
    })),
    ...item.claims.flatMap((claim, index): PrivacyQuestion[] => {
      const place = `Privacy policy · ${index + 1} of ${item.claims.length}`;
      const quote = `“${claim.says}”`;
      return [
        {
          field: 'claims',
          id: claim.id,
          place,
          quote,
          ask: 'Does the data map say the same?',
          options: CLAIM_CALLS,
          right: claim.proof ? 1 : 0,
          // An untrue sentence is explained after its proof, so this does not give the row away.
          reasons: [claim.proof ? 'This sentence is not true.' : claim.reason],
        },
        ...(claim.proof
          ? [
              {
                field: 'proofs' as const,
                id: claim.id,
                place,
                quote,
                ask: 'Which part of the case file shows that it is not true?',
                options: proofs.map(({ label }) => label),
                right: proofs.findIndex(({ id }) => id === claim.proof),
                reasons: [claim.reason],
              },
            ]
          : []),
      ];
    }),
    ...item.licences.map((licence, index): PrivacyQuestion => ({
      field: 'licences',
      id: licence.id,
      place: `Licences · ${index + 1} of ${item.licences.length}`,
      quote: `${licence.item}: ${licence.licence}`,
      ask: 'Can it go into the launch?',
      options: LICENCE_CALLS,
      right: licence.call,
      reasons: [licence.reason],
    })),
    ...item.steps.map((step, index): PrivacyQuestion => ({
      field: 'steps',
      id: step.id,
      place: `Inbox · ${index + 1} of ${item.steps.length}`,
      quote: item.message.text,
      ask: step.ask,
      options: step.options.map(({ text }) => text),
      right: step.best,
      reasons: step.options.map(({ why }) => why),
    })),
  ];
};

type StepDraft = readonly [
  id: string,
  ask: string,
  /** The best option comes first and is placed when the case is built. */
  options: readonly (readonly [text: string, why: string])[],
];

const privacyCase = (
  draft: Omit<PrivacyCase, 'answerKey' | 'steps'> & { readonly steps: readonly StepDraft[] },
): PrivacyCase => {
  const steps = draft.steps.map(([id, ask, options]): InboxStep => {
    const placed = placeAnswer(options, 0, draft.id, `inbox:${id}`);
    return {
      id,
      ask,
      options: placed.options.map(([text, why]) => ({ text, why })),
      best: placed.answer,
    };
  });
  const item = { ...draft, steps };
  const label = (field: PrivacyField) => (q: PrivacyQuestion) =>
    q.field === field
      ? [`- ${q.quote} → ${q.options[q.right]}. ${q.reasons[q.right] ?? q.reasons[0]}`]
      : [];
  const questions = questionsOf(item);
  return {
    ...item,
    answerKey: [
      `App: ${draft.app} Used by: ${draft.people}`,
      'Data map:',
      ...questions.flatMap(label('rows')),
      'Privacy policy (compared with the repaired data map):',
      ...questions.flatMap(label('claims')),
      'Untrue sentences and the part of the case file that shows it:',
      ...questions.flatMap(label('proofs')),
      'Licences:',
      ...questions.flatMap(label('licences')),
      `Message in the inbox, from ${draft.message.from}: ${draft.message.text}`,
      ...steps.map(
        (step) =>
          `- ${step.ask} → ${step.options[step.best]!.text} ${step.options[step.best]!.why}`,
      ),
      'A good written answer is polite, honest and in plain language, says what happens next, and promises nothing the data map contradicts. For example:',
      draft.modelReply,
    ].join('\n'),
  };
};

export const PRIVACY_CASES: readonly PrivacyCase[] = [
  privacyCase({
    id: 'pottery-bookings',
    tier: 1,
    title: 'Clay Corner: class bookings',
    brief:
      'A pottery studio wants to launch its booking app this week. An AI agent wrote the data map and the policy. Check them first.',
    app: 'People book a seat in a pottery class.',
    people: 'Adults in Malaysia.',
    rows: [
      {
        id: 'email',
        data: 'Email address',
        why: 'To sign in and to confirm a booking.',
        shared: 'Hosting, email provider',
        kept: 'Until the account is deleted.',
        call: 0,
        reason: 'It has a clear purpose, and it goes when the account goes.',
      },
      {
        id: 'birthday',
        data: 'Date of birth',
        why: 'It might be useful later.',
        shared: 'Hosting',
        kept: 'Until the account is deleted.',
        call: 1,
        reason: '“Might be useful” is not a purpose. Data you never collect cannot leak.',
        repaired: 'Not collected.',
      },
      {
        id: 'bookings',
        data: 'Class bookings',
        why: 'To keep a seat and show your classes.',
        shared: 'Hosting',
        kept: 'For ever.',
        call: 2,
        reason: 'The purpose is good, but an old booking is not needed for ever.',
        repaired: '12 months after the class.',
      },
      {
        id: 'backups',
        data: 'Backup copies',
        why: 'To restore the app after a fault.',
        shared: 'Hosting',
        kept: '30 days.',
        call: 0,
        reason: 'Backups have a purpose, and these expire by themselves.',
      },
    ],
    claims: [
      {
        id: 'share',
        says: 'We never share your data with anyone.',
        proof: 'email',
        reason:
          'The email address goes to the hosting and email providers. Say who receives data, and why.',
      },
      {
        id: 'bookings',
        says: 'We delete a booking 12 months after the class.',
        reason: 'It matches the repaired data map.',
      },
      {
        id: 'instant',
        says: 'When you delete your account, every copy is gone at once.',
        proof: 'backups',
        reason: 'Backup copies stay for up to 30 days. An honest policy says so.',
      },
    ],
    licences: [
      {
        id: 'calendar',
        item: 'Calendar library',
        licence: 'MIT licence.',
        call: 0,
        reason: 'MIT is permissive: use it, also in a paid app, and keep the copyright notice.',
      },
      {
        id: 'font',
        item: 'Title font',
        licence: '“Free for personal use only.”',
        call: 2,
        reason: 'A studio that sells classes is not personal use.',
      },
    ],
    message: {
      from: 'the address of a signed-up member',
      text: 'Please delete my account and all my data. Farah',
    },
    twist:
      'A message lands in the inbox: a member wants everything deleted. Decide what to do, then answer.',
    steps: [
      [
        'first',
        'What do you do first?',
        [
          [
            'Check that the request comes from the account owner.',
            'Otherwise anyone could delete someone else’s account.',
          ],
          ['Delete the account at once.', 'Quick, but you do not know yet who is asking.'],
          [
            'Ask for a photo of an identity card.',
            'That collects far more data than you need. A confirmation from the account is enough here.',
          ],
        ],
      ],
      [
        'where',
        'Where do you delete?',
        [
          [
            'In our database and at the email provider.',
            'You find the places in the data map. The backups expire by themselves.',
          ],
          ['In our database only.', 'The email provider still has the address.'],
          ['Nowhere: we hide the account.', 'Hidden data is still kept. That is not deleting.'],
        ],
      ],
    ],
    writeTo: 'Farah',
    modelReply:
      'Hello Farah, you confirmed this request from your account, so we have deleted your account and bookings, and removed your address at our email provider. Backup copies may still hold your data for up to 30 days; after that they are gone too. If you have a question, just answer this email.',
  }),
  privacyCase({
    id: 'plant-diary',
    tier: 1,
    title: 'Plant Diary: a copy of my data',
    brief:
      'Plant Diary reminds people to water their plants. The agent says the paperwork is done. Is it true?',
    app: 'People keep a diary of their plants and get reminders.',
    people: 'Adults in Malaysia and Germany.',
    rows: [
      {
        id: 'location',
        data: 'Exact location',
        why: 'The phone can give it.',
        shared: 'Hosting',
        kept: 'Until the account is deleted.',
        call: 1,
        reason: 'That the phone can give it is not a reason. A watering reminder does not need it.',
        repaired: 'Not collected.',
      },
      {
        id: 'email',
        data: 'Email address',
        why: 'To sign in and to reset a password.',
        shared: 'Hosting, email provider',
        kept: 'Until the account is deleted.',
        call: 0,
        reason: 'It has a clear purpose and an end.',
      },
      {
        id: 'news',
        data: 'Email address for offers',
        why: 'To send offers. Now switched on for everybody.',
        shared: 'Email provider',
        kept: 'Until the person stops it.',
        call: 3,
        reason:
          'Offers are not needed for the diary, so people choose them and can stop at any time.',
        repaired: 'Only after a clear yes, and until the person stops it.',
      },
      {
        id: 'crash',
        data: 'Crash reports with a device ID',
        why: 'To repair faults in the app.',
        shared: 'Crash-report service',
        kept: '10 years.',
        call: 2,
        reason:
          'A fault is repaired in weeks. A device ID can point to a person, so do not keep it for years.',
        repaired: '90 days.',
      },
    ],
    claims: [
      {
        id: 'offers',
        says: 'You only get offers if you said yes, and you can stop them at any time.',
        reason: 'It matches the repaired data map.',
      },
      {
        id: 'gdpr',
        says: 'We work from Malaysia, so European privacy law can never apply to us.',
        proof: 'people',
        reason:
          'The app is offered to people in Germany, so the GDPR can apply wherever you work from.',
      },
      {
        id: 'anonymous',
        says: 'Our crash reports hold nothing that can point to you.',
        proof: 'crash',
        reason: 'They hold a device ID, and that can be personal data.',
      },
    ],
    licences: [
      {
        id: 'photos',
        item: 'Plant photos from a web search',
        licence: 'No licence found.',
        call: 2,
        reason: 'No licence means that all rights are reserved.',
      },
      {
        id: 'icons',
        item: 'Leaf icons',
        licence: 'Apache-2.0 licence.',
        call: 0,
        reason: 'Apache-2.0 is permissive: use them and keep the notice.',
      },
    ],
    message: {
      from: 'an address you do not know',
      text: 'I am Jonas, I have an account. Please send me a copy of all my data to this new address.',
    },
    twist:
      'A message lands in the inbox: someone asks for a copy of all their data. Decide what to do, then answer.',
    steps: [
      [
        'first',
        'What do you do first?',
        [
          [
            'Ask Jonas to confirm from the account or its known address.',
            'Then you know that the owner is asking. Never send data to an address you have not checked.',
          ],
          [
            'Send the copy to the new address.',
            'If it is not Jonas, you have just given his data away.',
          ],
          [
            'Leave the message: people cannot ask for this.',
            'They can. Seeing your own data is a right in both laws of the lesson.',
          ],
        ],
      ],
      [
        'what',
        'Jonas confirms. What goes into the copy?',
        [
          [
            'His data from every place in the data map.',
            'That includes what the providers hold for you.',
          ],
          [
            'Only his plant diary.',
            'His email address, choices and crash reports are his data too.',
          ],
          ['The whole database, to be complete.', 'That gives him the data of everybody else.'],
        ],
      ],
    ],
    writeTo: 'the person who says they are Jonas',
    modelReply:
      'Hello, thank you for your message. You can have a copy of your data. To be sure that it goes to the right person, please confirm the request in the app, or from the email address of your account. After that we collect your data from our database and our providers, and we send it to your confirmed address.',
  }),
  privacyCase({
    id: 'dog-walks',
    tier: 2,
    title: 'Happy Paws: paid dog walks',
    brief:
      'Happy Paws takes bookings and payments for dog walks. Now there is money in the case, and money leaves papers behind.',
    app: 'Owners book and pay a dog walker. The walker sees where to fetch the dog.',
    people: 'Adults in Malaysia.',
    rows: [
      {
        id: 'address',
        data: 'Home address',
        why: 'The walker fetches the dog there.',
        shared: 'Hosting, the booked walker',
        kept: 'Until the account is deleted.',
        call: 0,
        reason: 'Without it nobody can fetch the dog, and only the booked walker sees it.',
      },
      {
        id: 'invoices',
        data: 'Invoices',
        why: 'The law asks for them, for tax.',
        shared: 'Hosting, bookkeeper',
        kept: 'As long as the tax rules ask.',
        call: 0,
        reason: 'A legal duty is a clear purpose, and it has an end.',
      },
      {
        id: 'track',
        data: 'Route of every walk',
        why: 'The owner can see the walk of today.',
        shared: 'Hosting, map provider',
        kept: 'For ever.',
        call: 2,
        reason: 'It is useful today. Kept for ever, it shows when somebody is never at home.',
        repaired: '7 days.',
      },
      {
        id: 'contacts',
        data: 'Phone contacts',
        why: 'Maybe for a “tell a friend” button.',
        shared: 'Hosting',
        kept: 'Until the account is deleted.',
        call: 1,
        reason:
          'These are data of other people, who were never asked, for a button that does not exist.',
        repaired: 'Not collected.',
      },
      {
        id: 'photo',
        data: 'Photo of owner and dog on our home page',
        why: 'To advertise. Now taken from every profile.',
        shared: 'Everybody',
        kept: 'Until the person asks us to stop.',
        call: 3,
        reason: 'A profile photo was not given for advertising. That new use needs its own yes.',
        repaired: 'Only after a clear yes, and until the person stops it.',
      },
    ],
    claims: [
      {
        id: 'walker',
        says: 'Only we can see your home address.',
        proof: 'address',
        reason: 'The booked walker sees it too. People should know that before they book.',
      },
      {
        id: 'route',
        says: 'We delete the route of a walk after 7 days.',
        reason: 'It matches the repaired data map.',
      },
      {
        id: 'all',
        says: 'If you leave, we delete everything about you, without exception.',
        proof: 'invoices',
        reason: 'The invoices stay as long as the tax rules ask. Name the exception.',
      },
      {
        id: 'english',
        says: 'This policy is in English only, and that is enough for everybody we serve.',
        proof: 'people',
        reason: 'For people in Malaysia, the PDPA asks for the notice in Malay and in English.',
      },
    ],
    licences: [
      {
        id: 'chart',
        item: 'Map drawing library',
        licence: 'AGPL licence.',
        call: 1,
        reason:
          'The AGPL can ask you to share your own source code, also when the program runs as a web service.',
      },
      {
        id: 'date',
        item: 'Date library',
        licence: 'BSD licence.',
        call: 0,
        reason: 'BSD is permissive: use it and keep the notice.',
      },
      {
        id: 'snippet',
        item: 'Price calculator from a public repository',
        licence: 'No licence file.',
        call: 2,
        reason: 'Public to read is not free to use. Without a licence you need permission.',
      },
    ],
    message: {
      from: 'the address of a customer, confirmed in the app',
      text: 'I moved away. Delete everything you have about me, also the invoices. Mei',
    },
    twist:
      'A message lands in the inbox: a customer wants everything deleted, invoices too. Decide what to do, then answer.',
    steps: [
      [
        'invoices',
        'What do you do with the invoices?',
        [
          [
            'Keep only what the law asks for, and tell Mei why.',
            'The exception covers the invoices, and nothing else.',
          ],
          ['Delete them too, because she asks.', 'You have to keep them for tax, so you cannot.'],
          [
            'Keep the whole account, because the invoices belong to it.',
            'One duty for invoices is no reason to keep the address, photos and routes.',
          ],
        ],
      ],
      [
        'others',
        'Who else has to delete something?',
        [
          [
            'The providers that got her data: hosting and maps.',
            'The data map names them. Deleting only your own copy is half the work.',
          ],
          [
            'Nobody: providers look after themselves.',
            'They hold the data for you, so you have to ask them.',
          ],
          ['Mei: she can write to each provider.', 'You shared the data, so this is your work.'],
        ],
      ],
      [
        'record',
        'What do you write down about this request?',
        [
          [
            'The date and what was done, without her data.',
            'It shows that you did it, and does not start a new pile of data.',
          ],
          ['Nothing at all.', 'Then you cannot show later that you handled it.'],
          ['A full copy of what was deleted, to be safe.', 'Then it was not deleted.'],
        ],
      ],
    ],
    writeTo: 'Mei',
    modelReply:
      'Hello Mei, we have deleted your account, your home address, your photo and your routes, and asked our hosting and map providers to delete their copies. We have to keep your invoices, because the tax rules ask for them. We use them for nothing else and delete them when that time is over.',
  }),
  privacyCase({
    id: 'town-choir',
    tier: 2,
    title: 'Town Choir: photos and a wrong name',
    brief:
      'A choir with members in two countries wants an app for rehearsals. The agent was generous with data and with promises.',
    app: 'Members see rehearsals, say if they come, and look at concert photos.',
    people: 'Adults in Malaysia and France.',
    rows: [
      {
        id: 'concert',
        data: 'Concert photos with names',
        why: 'To show them on the public page. Now switched on for every member.',
        shared: 'Everybody',
        kept: 'Until the person asks us to stop.',
        call: 3,
        reason: 'Joining a choir is not a yes to being on a public page with your name.',
        repaired: 'Only after a clear yes, and until the person stops it.',
      },
      {
        id: 'name',
        data: 'Name and voice group',
        why: 'The conductor plans the rehearsal with it.',
        shared: 'Hosting, the other members',
        kept: 'Until the member leaves.',
        call: 0,
        reason: 'It is what a choir needs, and it ends when the member leaves.',
      },
      {
        id: 'health',
        data: 'Reason for being ill',
        why: 'The form had room for it.',
        shared: 'Hosting, the other members',
        kept: 'Until the member leaves.',
        call: 1,
        reason: 'Health is very private. “I am not coming” is all the conductor needs.',
        repaired: 'Not collected.',
      },
      {
        id: 'attendance',
        data: 'Who came to a rehearsal',
        why: 'To plan the next concert.',
        shared: 'Hosting, the conductor',
        kept: '15 years.',
        call: 2,
        reason: 'After the concert the list has done its work.',
        repaired: 'Until the end of the season.',
      },
      {
        id: 'visits',
        data: 'Page views, without names',
        why: 'To see which pages people use.',
        shared: 'Analytics provider',
        kept: '12 months.',
        call: 0,
        reason: 'There are no names in it, it has a purpose, and it ends.',
      },
    ],
    claims: [
      {
        id: 'season',
        says: 'We keep the rehearsal list until the end of the season.',
        reason: 'It matches the repaired data map.',
      },
      {
        id: 'analytics',
        says: 'We use no outside service to see how the app is used.',
        proof: 'visits',
        reason: 'An analytics provider gets the page views. Without names it still has to be told.',
      },
      {
        id: 'members',
        says: 'Other members can see your name and voice group.',
        reason: 'The data map says so too. An honest policy also tells the less nice parts.',
      },
      {
        id: 'rights',
        says: 'Only members in Malaysia can ask to see or correct their data.',
        proof: 'people',
        reason: 'There are members in France as well, and the GDPR gives them those rights too.',
      },
    ],
    licences: [
      {
        id: 'player',
        item: 'Audio player',
        licence: 'GPL licence. We want to hand out the app with it inside.',
        call: 1,
        reason:
          'The GPL is copyleft: if you distribute a program built on it, you may have to share your source.',
      },
      {
        id: 'logo',
        item: 'Logo',
        licence: 'Made by an AI, “just like the logo of a famous opera house”.',
        call: 2,
        reason: 'A close copy of someone’s logo stays their logo, whoever or whatever drew it.',
      },
      {
        id: 'forms',
        item: 'Form library',
        licence: 'MIT licence.',
        call: 0,
        reason: 'MIT is permissive: use it and keep the notice.',
      },
    ],
    message: {
      from: 'a member, sent from inside the app',
      text: 'My name is spelled wrong everywhere, and I do not want to be in the public photos any more. Claire',
    },
    twist:
      'A message lands in the inbox: a member wants a correction and takes back a yes. Decide what to do, then answer.',
    steps: [
      [
        'yes',
        'Claire said yes to the photos last year. What now?',
        [
          [
            'Take the photos of her off the public page.',
            'A yes can be taken back, and that has to be as easy as giving it.',
          ],
          ['Keep them: she said yes.', 'A yes is not for ever.'],
          ['Ask her for a good reason first.', 'She does not need one.'],
        ],
      ],
      [
        'correct',
        'Where do you correct her name?',
        [
          [
            'Everywhere the data map shows it.',
            'Keeping data correct is one of the seven principles of the PDPA, and a right in the GDPR.',
          ],
          [
            'On her own profile page only.',
            'Then the member list and the photos still show the wrong name.',
          ],
          ['Nowhere: she can make a new account.', 'People may ask you to correct what you hold.'],
        ],
      ],
      [
        'membership',
        'Does she have to leave the choir app now?',
        [
          ['No. Only the photos stop.', 'She took back one yes. The rest has its own purpose.'],
          [
            'Yes. Without a yes to all, nobody can be a member.',
            'Then the yes was never a free choice.',
          ],
          ['Yes, and we delete her account to be safe.', 'She did not ask for that.'],
        ],
      ],
    ],
    writeTo: 'Claire',
    modelReply:
      'Hello Claire, thank you for telling us. We have corrected your name in your profile, the member list and the rehearsal lists. We have also taken the photos of you off our public page. You stay a member as before, and nothing else changes. If you still see a wrong name or a photo, please tell us.',
  }),
  privacyCase({
    id: 'night-runners',
    tier: 3,
    title: 'Night Runners: where was she?',
    brief:
      'A running app knows where people are at night. That makes every row, every sentence and every request more serious.',
    app: 'Runners record a route and share it with a running group if they want.',
    people: 'Adults in Malaysia, Spain and Germany.',
    rows: [
      {
        id: 'routes',
        data: 'Running routes',
        why: 'The runner wants to see the runs again.',
        shared: 'Hosting, map provider',
        kept: 'Until the runner deletes them.',
        call: 0,
        reason: 'It is what the app is for, and the runner decides when it ends.',
      },
      {
        id: 'live',
        data: 'Live position for the group',
        why: 'Friends can follow a run. Now switched on for everybody.',
        shared: 'The running group',
        kept: 'Until the run ends.',
        call: 3,
        reason: 'Some people want this, and others are put in danger by it. Each runner chooses.',
        repaired: 'Only after a clear yes, and until the run ends.',
      },
      {
        id: 'logs',
        data: 'Sign-in records with internet address',
        why: 'To notice a stolen account.',
        shared: 'Hosting',
        kept: 'For ever.',
        call: 2,
        reason: 'Security is a good purpose. A sign-in of years ago does not help it.',
        repaired: '6 months.',
      },
      {
        id: 'weight',
        data: 'Weight and heart rate',
        why: 'The watch sends it. No screen uses it.',
        shared: 'Hosting',
        kept: 'Until the account is deleted.',
        call: 1,
        reason: 'Nothing in the app uses it, and data about the body is very private.',
        repaired: 'Not collected.',
      },
      {
        id: 'backups',
        data: 'Backup copies',
        why: 'To restore the app after a fault.',
        shared: 'Backup provider in another country',
        kept: '30 days.',
        call: 0,
        reason: 'It has a purpose and an end. That it goes abroad has to be in the policy.',
      },
    ],
    claims: [
      {
        id: 'abroad',
        says: 'Your data never leaves your own country.',
        proof: 'backups',
        reason:
          'The backups go to a provider in another country. For people in the EU that needs extra safeguards.',
      },
      {
        id: 'live',
        says: 'Your group sees where you are only if you switched that on.',
        reason: 'It matches the repaired data map.',
      },
      {
        id: 'signin',
        says: 'We keep no record of when and where you sign in.',
        proof: 'logs',
        reason: 'The sign-in records stay for 6 months, with the internet address.',
      },
      {
        id: 'maps',
        says: 'A map provider receives your routes, so that we can draw them.',
        reason: 'The data map says so too: it names who receives the data, and why.',
      },
    ],
    licences: [
      {
        id: 'mapdata',
        item: 'Route planner on our server',
        licence: 'AGPL licence. We changed its code.',
        call: 1,
        reason:
          'With the AGPL, running a changed program as a web service can already mean sharing the source.',
      },
      {
        id: 'sounds',
        item: 'Start and stop sounds',
        licence: 'Bought: commercial use allowed, name the maker.',
        call: 0,
        reason: 'The licence allows your use. Naming the maker is its condition.',
      },
      {
        id: 'badge',
        item: 'Badge pictures from another running app',
        licence: '“All rights reserved.”',
        call: 2,
        reason: 'You need permission from the maker, also for a small picture.',
      },
    ],
    message: {
      from: 'an address you do not know',
      text: 'My wife uses your app. I need her routes of last month. It is urgent, I am her husband!',
    },
    twist:
      'A message lands in the inbox: someone wants the routes of another person, and it is urgent. Decide what to do, then answer.',
    steps: [
      [
        'send',
        'Do you send the routes?',
        [
          [
            'No. They belong to the runner, and only she can ask.',
            'Being family gives no right to her data, and it could put her in danger.',
          ],
          [
            'Yes, if he sends a photo of the wedding.',
            'Even if he is her husband, the data is hers.',
          ],
          ['Yes, but only the last week.', 'One route is enough to show where she runs at night.'],
        ],
      ],
      [
        'say',
        'What may your answer tell him about her?',
        [
          [
            'Nothing, not even whether she has an account.',
            'That she uses the app is personal data too.',
          ],
          [
            'That she has an account, but her routes are private.',
            'You have just confirmed something about her.',
          ],
          [
            'When she signed in last, to calm him down.',
            'That gives away data, however kind it is meant.',
          ],
        ],
      ],
      [
        'urgent',
        'He writes that somebody may be in danger. What then?',
        [
          [
            'Tell him to call the police. An official request goes to our contact person.',
            'The police can act fast. You check an official request and ask for advice.',
          ],
          [
            'Send the routes after all.',
            'Pressure is a well-known way to get data. You cannot check his story.',
          ],
          ['Do not answer any more.', 'If there is danger, he should at least know where to go.'],
        ],
      ],
    ],
    writeTo: 'the person who asks',
    modelReply:
      'Hello, we understand that this matters to you. We give personal data only to the account owner, after we have checked who is asking. We cannot say whether someone has an account with us. If you think that somebody is in danger, please call the police now. They know how to reach us with an official request.',
  }),
  privacyCase({
    id: 'tutor-match',
    tier: 3,
    title: 'Tutor Match: the open file',
    brief:
      'Tutor Match brings adult students and tutors together. It is almost ready. Then something goes wrong, and the clock is running.',
    app: 'Adult students find a tutor, book a lesson and write to each other.',
    people: 'Adults in Malaysia and Germany.',
    rows: [
      {
        id: 'messages',
        data: 'Messages between student and tutor',
        why: 'They agree on lessons in the app.',
        shared: 'Hosting',
        kept: 'For ever.',
        call: 2,
        reason: 'They are needed around the lessons. Old private messages only add risk.',
        repaired: '6 months after the last lesson.',
      },
      {
        id: 'email',
        data: 'Name and email address',
        why: 'To sign in and to confirm a lesson.',
        shared: 'Hosting, email provider',
        kept: 'Until the account is deleted.',
        call: 0,
        reason: 'It has a clear purpose, and it goes when the account goes.',
      },
      {
        id: 'training',
        data: 'Messages to train an AI helper',
        why: 'For a new feature. Now switched on for everybody.',
        shared: 'AI provider',
        kept: 'Until the person stops it.',
        call: 3,
        reason: 'People wrote to a tutor, not to a training set. A new purpose needs a new yes.',
        repaired: 'Only after a clear yes, and until the person stops it.',
      },
      {
        id: 'marks',
        data: 'School marks of ten years ago',
        why: 'It makes the profile look full.',
        shared: 'Hosting, all tutors',
        kept: 'Until the account is deleted.',
        call: 1,
        reason: 'A full page is not a purpose. The tutor can ask what the student wants to learn.',
        repaired: 'Not collected.',
      },
      {
        id: 'payments',
        data: 'Payments, without card numbers',
        why: 'To pay the tutor and for the tax rules.',
        shared: 'Payment provider',
        kept: 'As long as the tax rules ask.',
        call: 0,
        reason: 'It has a purpose and an end, and the card number stays with the payment provider.',
      },
    ],
    claims: [
      {
        id: 'cards',
        says: 'We do not store your card number ourselves.',
        reason: 'The data map says so too: payments are kept without card numbers.',
      },
      {
        id: 'ai',
        says: 'No outside company ever works with your messages.',
        proof: 'training',
        reason: 'After a yes, the AI provider gets them. The policy has to say that.',
      },
      {
        id: 'mail',
        says: 'An email provider receives your address, to send confirmations.',
        reason: 'It matches the data map, and it says why.',
      },
      {
        id: 'delete',
        says: 'Your messages are deleted as soon as a lesson ends.',
        proof: 'messages',
        reason: 'They stay for 6 months after the last lesson. A nicer promise is still untrue.',
      },
    ],
    licences: [
      {
        id: 'editor',
        item: 'Text editor',
        licence: 'MIT licence.',
        call: 0,
        reason: 'MIT is permissive: use it and keep the notice.',
      },
      {
        id: 'terms',
        item: 'Terms of use from a large tutoring site',
        licence: 'Copied word for word.',
        call: 2,
        reason: 'The text may be protected, and it describes their app, not yours.',
      },
      {
        id: 'video',
        item: 'Video call program inside our app',
        licence: 'GPL licence. We hand out the app to users.',
        call: 1,
        reason:
          'The GPL is copyleft: if you distribute a program built on it, you may have to share your source.',
      },
    ],
    message: {
      from: 'your hosting provider',
      text: 'Your export file with 300 names, email addresses and messages was open to everybody for two days.',
    },
    twist:
      'A message lands in the inbox: personal data was open to everybody. Decide what to do, then tell the people it is about.',
    steps: [
      [
        'first',
        'What do you do first?',
        [
          [
            'Close the file, keep the records, and write down when we heard of it.',
            'Stop the leak first. The records show who opened the file, and the time matters for the law.',
          ],
          ['Delete the file and all records of it.', 'Then nobody can find out what happened.'],
          [
            'Wait until somebody complains.',
            'The people it is about cannot protect themselves if they do not know.',
          ],
        ],
      ],
      [
        'report',
        'Some of the people live in Germany. Who has to know, and when?',
        [
          [
            'If it has to be reported: the authority, normally within 72 hours.',
            'That is the GDPR. Malaysia asks for notice as well, so check both and get advice today.',
          ],
          ['Nobody, because the file is closed again.', 'Closing it does not undo the two days.'],
          [
            'The authority, once we know every detail.',
            'The clock starts when you become aware of it. Details can follow.',
          ],
        ],
      ],
      [
        'people',
        'What do you tell the people it is about?',
        [
          [
            'What was open, what we did, and what they can do now.',
            'Then they can watch out for strange messages.',
          ],
          ['That there was a small technical problem.', 'That hides what they need to know.'],
          ['That their data is perfectly safe.', 'It was open for two days, so this is not true.'],
        ],
      ],
    ],
    writeTo: 'the 300 people it is about',
    modelReply:
      'Hello, we made a mistake, and it is about your data. A file with your name, email address and messages in our app was open on the internet for two days. We have closed it, and we are finding out who opened it. Card numbers were not in it. Please be careful with unexpected messages that name your tutor or lessons. Write to our privacy contact with any question. We are sorry, and we will tell you what we find.',
  }),
];
