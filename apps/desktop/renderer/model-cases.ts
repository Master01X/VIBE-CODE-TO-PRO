import type { LabCase } from './lab-engine.js';

/** Where a noun from the stories belongs in the data model. */
export type NounKind = 'entity' | 'field' | 'skip';

export const NOUN_KINDS: readonly { id: NounKind; label: string; meaning: string }[] = [
  {
    id: 'entity',
    label: 'Its own table',
    meaning: 'A main type of thing the product keeps many records of, each with its own ID.',
  },
  {
    id: 'field',
    label: 'A field',
    meaning: 'One piece of information about another thing; it lives as a column in that table.',
  },
  {
    id: 'skip',
    label: 'Not needed',
    meaning:
      'No story needs it stored: it is personal data with no use, or it can be worked out from other data.',
  },
];

/** What can be wrong with one table line of a draft model, or "sound" when nothing is. */
export type ModelFlaw =
  | 'sound'
  | 'no-key'
  | 'link-wrong-side'
  | 'list-in-field'
  | 'wrong-type'
  | 'copied-data'
  | 'not-needed';

export const MODEL_FLAWS: readonly { id: ModelFlaw; label: string; meaning: string }[] = [
  {
    id: 'sound',
    label: 'Sound',
    meaning: 'Has an ID, sensible types, and its links point the right way.',
  },
  { id: 'no-key', label: 'No ID', meaning: 'Nothing tells one record from another.' },
  {
    id: 'link-wrong-side',
    label: 'Link on the wrong side',
    meaning:
      'The "one" side points at the "many" side. In one-to-many, each child stores its parent’s ID.',
  },
  {
    id: 'list-in-field',
    label: 'List in one field',
    meaning: 'Several values squeezed into one text field; they need a row each.',
  },
  {
    id: 'wrong-type',
    label: 'Wrong type',
    meaning: 'A date, a number or a yes/no stored as plain text.',
  },
  {
    id: 'copied-data',
    label: 'Copied data',
    meaning:
      'Stores something that already lives elsewhere or can be worked out from other tables; it will go out of step.',
  },
  {
    id: 'not-needed',
    label: 'Not needed',
    meaning: 'Stores personal data that no story needs.',
  },
];

export interface ModelNoun {
  readonly id: string;
  readonly text: string;
  readonly kind: NounKind;
  readonly why: string;
}

export interface DraftTable {
  readonly id: string;
  /** One table in the tool's own format: `name: field TYPE CONSTRAINTS, …`. */
  readonly line: string;
  readonly flaw: ModelFlaw;
  /** The field at fault (every flaw except sound and no-key). */
  readonly field?: string;
  /** Why: shown once the line is right (or revealed) and given to the Scorer. */
  readonly why: string;
}

export interface ModelCase extends LabCase {
  readonly twist: string;
  readonly client: { readonly name: string; readonly product: string };
  /** The user stories the model must serve. */
  readonly stories: readonly string[];
  readonly nouns: readonly ModelNoun[];
  readonly draft: readonly DraftTable[];
  /** How to change the model for the late story; exactly one is right. */
  readonly twistOptions: readonly string[];
  readonly twistAnswer: number;
  readonly twistWhy: string;
  /** Hints by draft line id (and "nouns"): level 1 shown, level 2 counted, level 3 none. */
  readonly hints?: Readonly<Record<string, string>>;
}

type Spec = Omit<ModelCase, 'answerKey' | 'nouns' | 'draft'> & {
  readonly nouns: readonly (readonly [string, NounKind, string, string])[];
  readonly draft: readonly (
    | readonly [string, ModelFlaw, string, string]
    | readonly [string, ModelFlaw, string, string, string]
  )[];
};

const KIND_LABEL: Record<NounKind, string> = {
  entity: 'its own table',
  field: 'a field',
  skip: 'not needed',
};

const makeCase = (spec: Spec): ModelCase => {
  const nouns = spec.nouns.map(([id, kind, text, why]) => ({ id, kind, text, why }));
  const draft = spec.draft.map(([id, flaw, line, why, field]) => ({
    id,
    flaw,
    line,
    why,
    ...(field === undefined ? {} : { field }),
  }));
  return {
    ...spec,
    nouns,
    draft,
    answerKey: [
      `Case: ${spec.title}. Client: ${spec.client.name}, ${spec.client.product}`,
      ...spec.stories.map((story) => `Story: ${story}`),
      ...nouns.map((noun) => `"${noun.text}" is ${KIND_LABEL[noun.kind]}: ${noun.why}`),
      ...draft.map((table) => `Line "${table.line}" is ${table.flaw}: ${table.why}`),
      `Twist ruling: ${spec.twistOptions[spec.twistAnswer]} (${spec.twistWhy})`,
    ].join('\n'),
  };
};

export const MODEL_CASES: readonly ModelCase[] = [
  makeCase({
    id: 'book-swap',
    tier: 1,
    title: 'Street book-swap shelf',
    brief:
      'Joan wants to know who has which book from her street shelf. Sort what to store, review her draft model line by line, then change it for a new request.',
    client: {
      name: 'Joan, book-swap shelf keeper',
      product: 'a record of who borrowed which book from the street shelf',
    },
    stories: [
      'As a member, I can see which books are on the shelf.',
      'As a member, I can borrow a book and see when to bring it back.',
      'As a member, I can leave a short note on a book for the next reader.',
      'As Joan, I can see who has which book.',
    ],
    nouns: [
      ['n1', 'field', 'Book title', 'One piece of information about a book: a column in books.'],
      [
        'n2',
        'entity',
        'Member',
        'Many members, each borrowing books: a table with an ID per member.',
      ],
      [
        'n3',
        'skip',
        'Member’s date of birth',
        'No story needs it, and it is personal data: do not collect it.',
      ],
      ['n4', 'entity', 'Book', 'The shelf holds many books, each borrowed many times.'],
      ['n5', 'field', 'Due date', 'Belongs to one borrowing: a column in loans.'],
      [
        'n6',
        'entity',
        'Loan',
        'Each borrowing connects one member and one book on a date: its own table.',
      ],
      ['n7', 'skip', 'Member’s home address', 'Nothing is posted or delivered; no story needs it.'],
      ['n8', 'entity', 'Note', 'Members leave many notes on many books: its own table.'],
    ],
    draft: [
      [
        'l1',
        'not-needed',
        'members: id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE, date_of_birth DATE',
        'No story uses a member’s birthday; storing it only adds privacy risk.',
        'date_of_birth',
      ],
      [
        'l2',
        'sound',
        'books: id INTEGER PRIMARY KEY, title TEXT NOT NULL, author TEXT',
        'An ID, the title the shelf needs, and nothing extra.',
      ],
      [
        'l3',
        'no-key',
        'loans: book_id INTEGER REFERENCES books(id), member_id INTEGER REFERENCES members(id), due_date DATE',
        'Without an ID, two loans of the same book by the same member cannot be told apart or updated.',
      ],
      [
        'l4',
        'copied-data',
        'notes: id INTEGER PRIMARY KEY, book_id INTEGER REFERENCES books(id), member_id INTEGER REFERENCES members(id), member_name TEXT, body TEXT NOT NULL',
        'The name already lives in members; member_id is enough, and a copy goes stale when a member changes their name.',
        'member_name',
      ],
    ],
    twist: 'Joan: "Members keep asking who had this book before them."',
    twistOptions: [
      'Add previous_member_id to books',
      'Add a history field to books listing every borrower’s name',
      'Keep every loan instead of deleting it, and add returned_on DATE to loans',
      'Make a book_history table that copies each loan when it ends',
    ],
    twistAnswer: 2,
    twistWhy:
      'The loans table already is the history, as long as loans are kept. A returned_on date shows which loans are finished; no copy or list is needed.',
    hints: {
      nouns: 'Ask of each one: are there many of these, or is it one detail about something else?',
      l3: 'How would you point at exactly one of these rows?',
      l4: 'Is any field already stored in another table?',
    },
  }),
  makeCase({
    id: 'choir',
    tier: 1,
    title: 'Choir rehearsal register',
    brief:
      'Sam runs two choirs and wants a rehearsal register. Sort what to store, review the draft model, then change it for a new request.',
    client: {
      name: 'Sam, choir leader',
      product: 'attendance for the youth and adult choirs’ rehearsals',
    },
    stories: [
      'As a singer, I can see my choir’s rehearsal dates.',
      'As Sam, I can mark who came to each rehearsal.',
      'As Sam, I can see how often each singer came this term.',
      'Each singer belongs to one of the two choirs.',
    ],
    nouns: [
      ['n1', 'entity', 'Rehearsal', 'Many rehearsals, each with its own date and register.'],
      ['n2', 'field', 'Voice part', 'One detail about a singer: a column in singers.'],
      ['n3', 'skip', 'Singer’s bank details', 'Nothing is paid through the register.'],
      ['n4', 'entity', 'Singer', 'Many singers, each with their own attendance.'],
      ['n5', 'field', 'Rehearsal date', 'One detail about a rehearsal.'],
      ['n6', 'entity', 'Choir', 'Two choirs, each with many singers and rehearsals.'],
      ['n7', 'skip', 'Singer’s medical notes', 'Sensitive, and no story needs it.'],
      [
        'n8',
        'entity',
        'Attendance mark',
        'One row per singer per rehearsal: that is how "who came" is stored.',
      ],
    ],
    draft: [
      [
        'l1',
        'link-wrong-side',
        'choirs: id INTEGER PRIMARY KEY, name TEXT NOT NULL, singer_id INTEGER REFERENCES singers(id)',
        'This lets a choir hold only one singer. Each singer belongs to one choir, so singers needs choir_id instead.',
        'singer_id',
      ],
      [
        'l2',
        'not-needed',
        'singers: id INTEGER PRIMARY KEY, name TEXT NOT NULL, voice_part TEXT, bank_account TEXT',
        'No story involves money; bank details are risky to hold for nothing.',
        'bank_account',
      ],
      [
        'l3',
        'sound',
        'rehearsals: id INTEGER PRIMARY KEY, choir_id INTEGER REFERENCES choirs(id), held_on DATE NOT NULL',
        'An ID, a real date, and each rehearsal points at its choir.',
      ],
      [
        'l4',
        'list-in-field',
        'attendance: id INTEGER PRIMARY KEY, rehearsal_id INTEGER REFERENCES rehearsals(id), present_singers TEXT',
        'Names squeezed into one text field cannot be counted per singer. Store one row per singer per rehearsal.',
        'present_singers',
      ],
    ],
    twist: 'Sam: "I also want to record when someone sent apologies, not just present or absent."',
    twistOptions: [
      'Add an apologies field to rehearsals listing who sent them',
      'Add a status field to each attendance row (one row per singer per rehearsal): present, apologies or absent',
      'Add sent_apologies BOOLEAN to singers',
      'Make an apologies table that repeats the attendance table',
    ],
    twistAnswer: 1,
    twistWhy:
      'Apologies belong to one singer at one rehearsal, which is exactly an attendance row. A status field there covers all three cases without lists or copies.',
    hints: {
      nouns: 'Who came to which rehearsal: is that one detail, or many records?',
      l1: 'How many singers can this choir row point at?',
      l4: 'Could you count one singer’s visits from this field?',
    },
  }),
  makeCase({
    id: 'climbing-wall',
    tier: 2,
    title: 'Climbing wall route log',
    brief:
      'A climbing wall wants climbers to log the routes they climb. Sort what to store, review a longer draft model, then change it for a new request.',
    client: {
      name: 'Mo, climbing wall manager',
      product: 'a log of routes and the climbers who climbed them',
    },
    stories: [
      'As a climber, I can see the current routes with their grade and hold colour.',
      'As a climber, I can log that I climbed a route, and when.',
      'As staff, I can retire a route when the wall is reset.',
      'As staff, I can see who set each route.',
      'As staff, I can check a climber’s membership is paid up.',
    ],
    nouns: [
      ['n1', 'entity', 'Route', 'Many routes, each climbed by many climbers.'],
      ['n2', 'field', 'Grade', 'One detail about a route.'],
      ['n3', 'skip', 'Climber’s weight', 'No story needs it, and it is personal.'],
      ['n4', 'entity', 'Ascent', 'Each climb links one climber and one route on a date.'],
      ['n5', 'entity', 'Setter', 'Staff who set many routes.'],
      ['n6', 'field', 'Hold colour', 'One detail about a route.'],
      ['n7', 'entity', 'Climber', 'Many climbers, each with their own log.'],
      [
        'n8',
        'skip',
        'Climber’s passport number',
        'Never needed to log climbs; a serious privacy risk.',
      ],
      ['n9', 'field', 'Date of an ascent', 'One detail about an ascent.'],
      [
        'n10',
        'entity',
        'Membership',
        'Each climber can renew many times; each period is a record.',
      ],
    ],
    draft: [
      [
        'l1',
        'wrong-type',
        'routes: id INTEGER PRIMARY KEY, grade TEXT NOT NULL, colour TEXT, retired TEXT',
        'Retired is a yes/no, so it should be BOOLEAN; as text it could hold "yes", "Y" or "retired" and filters break.',
        'retired',
      ],
      [
        'l2',
        'sound',
        'climbers: id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE',
        'An ID, a name, and a unique email to sign in with.',
      ],
      [
        'l3',
        'no-key',
        'memberships: climber_id INTEGER REFERENCES climbers(id), paid_until DATE',
        'Each renewal needs its own ID, or staff cannot correct one period without touching the others.',
      ],
      [
        'l4',
        'copied-data',
        'ascents: id INTEGER PRIMARY KEY, climber_id INTEGER REFERENCES climbers(id), route_id INTEGER REFERENCES routes(id), route_grade TEXT, climbed_on DATE',
        'The grade already lives in routes; route_id is enough, and a copy is wrong the moment a grade is corrected.',
        'route_grade',
      ],
      [
        'l5',
        'link-wrong-side',
        'setters: id INTEGER PRIMARY KEY, name TEXT NOT NULL, route_id INTEGER REFERENCES routes(id)',
        'A setter sets many routes, but this row can point at only one. Routes need setter_id instead.',
        'route_id',
      ],
    ],
    twist: 'Mo: "Two setters often set a route together."',
    twistOptions: [
      'A link table route_setters with route_id and setter_id, one row per setter per route',
      'Add second_setter_id to routes',
      'Add a setter_names field to routes listing everyone who set it',
      'Copy the route once for each setter',
    ],
    twistAnswer: 0,
    twistWhy:
      'Many setters per route and many routes per setter is a many-to-many relationship. It needs a link table with a row for each pairing; extra columns or lists break at the third setter.',
    hints: {
      l1: 'What kind of value is "retired"?',
      l3: 'How would staff fix one renewal by mistake entered twice?',
      l5: 'How many routes can one setter row point at?',
    },
  }),
  makeCase({
    id: 'tutoring',
    tier: 2,
    title: 'Maths tutoring sessions',
    brief:
      'A tutoring business wants to book sessions and track what was covered. Sort what to store, review the draft model, then change it for a new request.',
    client: {
      name: 'Rosa, tutoring business owner',
      product: 'session booking and a record of what each session covered',
    },
    stories: [
      'As a parent, I can book a session with a tutor for my child.',
      'As a tutor, I can record which topics a session covered.',
      'As a tutor, I can write a short note for the parent after a session.',
      'As Rosa, I can see each tutor’s sessions this month.',
    ],
    nouns: [
      ['n1', 'entity', 'Student', 'A parent may have several children, each with many sessions.'],
      ['n2', 'skip', 'Parent’s employer', 'Nothing about tutoring needs it.'],
      ['n3', 'entity', 'Session', 'Many sessions, each with one tutor and one time.'],
      ['n4', 'field', 'Session start time', 'One detail about a session.'],
      ['n5', 'entity', 'Tutor', 'Several tutors, each with many sessions.'],
      ['n6', 'field', 'Student’s school year', 'One detail about a student.'],
      ['n7', 'skip', 'Student’s photo', 'Personal data of a child that no story needs.'],
      ['n8', 'entity', 'Parent', 'Each parent books for one or more children.'],
    ],
    draft: [
      [
        'l1',
        'sound',
        'students: id INTEGER PRIMARY KEY, parent_id INTEGER REFERENCES parents(id), name TEXT NOT NULL, school_year INTEGER',
        'Each child points at their parent, and the school year is a number.',
      ],
      [
        'l2',
        'list-in-field',
        'sessions: id INTEGER PRIMARY KEY, student_id INTEGER REFERENCES students(id), tutor_id INTEGER REFERENCES tutors(id), starts_at DATETIME, topics TEXT',
        'Topics squeezed into one text field cannot be searched or counted; store one row per topic covered.',
        'topics',
      ],
      [
        'l3',
        'not-needed',
        'parents: id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE, employer TEXT',
        'Booking sessions never needs a parent’s employer.',
        'employer',
      ],
      [
        'l4',
        'no-key',
        'session_notes: session_id INTEGER REFERENCES sessions(id), note TEXT NOT NULL',
        'Without an ID, a tutor cannot edit one note when a session has two.',
      ],
      [
        'l5',
        'link-wrong-side',
        'tutors: id INTEGER PRIMARY KEY, name TEXT NOT NULL, session_id INTEGER REFERENCES sessions(id)',
        'A tutor has many sessions, but this points at one. Sessions already store tutor_id, which is the right side.',
        'session_id',
      ],
    ],
    twist: 'Rosa: "Sometimes two siblings share one session."',
    twistOptions: [
      'Add a student_ids field to sessions listing both children',
      'Add second_student_id to sessions',
      'Book the session twice, once per sibling',
      'A link table session_students with session_id and student_id, and drop student_id from sessions',
    ],
    twistAnswer: 3,
    twistWhy:
      'A session can now have many students, and a student has many sessions: many-to-many, so a link table. Booking twice would double-book the tutor and copy the session.',
    hints: {
      nouns: 'Is the parent the one being tutored?',
      l2: 'Could Rosa count how often "fractions" was covered from this field?',
      l5: 'Which table already says which tutor runs a session?',
    },
  }),
  makeCase({
    id: 'food-bank',
    tier: 3,
    title: 'Food bank collections',
    brief:
      'A food bank wants to record parcel collections by referred households. Sort what to store, review a larger draft model, then change it for a data rule.',
    client: {
      name: 'Ife, food bank coordinator',
      product: 'a record of referrals, parcel collections and volunteer shifts',
    },
    stories: [
      'A referral agency refers a household to the food bank.',
      'As a volunteer, I record a parcel collection with its date and parcel size.',
      'As Ife, I can see how many parcels each household had this year (the limit is six).',
      'As Ife, I plan who works each shift.',
      'As Ife, I can see which volunteer handed out each parcel.',
    ],
    nouns: [
      ['n1', 'entity', 'Collection', 'Each parcel handed out is a record with a date and size.'],
      ['n2', 'field', 'Household size', 'One detail about a household; it sets the parcel size.'],
      [
        'n3',
        'skip',
        'Names of everyone in the household',
        'The size is enough to pack a parcel; names of every member add risk for no use.',
      ],
      ['n4', 'entity', 'Referral agency', 'Several agencies, each referring many households.'],
      [
        'n5',
        'skip',
        'Parcels this year',
        'Worked out by counting collections; storing it separately lets it drift.',
      ],
      ['n6', 'entity', 'Volunteer', 'Many volunteers, each working many shifts.'],
      ['n7', 'field', 'Collection date', 'One detail about a collection.'],
      ['n8', 'entity', 'Household', 'Each household collects many parcels.'],
      [
        'n9',
        'skip',
        'Reason for hardship',
        'Highly sensitive; the referring agency holds it, and no story here needs it.',
      ],
      ['n10', 'entity', 'Shift', 'Many shifts, each worked by several volunteers.'],
    ],
    draft: [
      [
        'l1',
        'sound',
        'agencies: id INTEGER PRIMARY KEY, name TEXT NOT NULL, contact_email TEXT',
        'An ID and how to reach the agency; nothing more.',
      ],
      [
        'l2',
        'not-needed',
        'households: id INTEGER PRIMARY KEY, agency_id INTEGER REFERENCES agencies(id), postcode TEXT, people_count INTEGER, hardship_reason TEXT',
        'The reason for hardship is highly sensitive and no story needs it; the agency already holds it.',
        'hardship_reason',
      ],
      [
        'l3',
        'list-in-field',
        'shifts: id INTEGER PRIMARY KEY, shift_date DATE NOT NULL, volunteer_names TEXT',
        'Names in one text field cannot be linked to volunteers or counted; use one row per volunteer per shift.',
        'volunteer_names',
      ],
      [
        'l4',
        'wrong-type',
        'collections: id INTEGER PRIMARY KEY, household_id INTEGER REFERENCES households(id), volunteer_id INTEGER REFERENCES volunteers(id), collected_on TEXT, parcel_size TEXT',
        'A date stored as text cannot be filtered to "this year" reliably, so the limit check breaks. Use DATE.',
        'collected_on',
      ],
      [
        'l5',
        'sound',
        'volunteers: id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT',
        'An ID, a name, and a phone number for shift changes.',
      ],
      [
        'l6',
        'copied-data',
        'household_totals: household_id INTEGER PRIMARY KEY REFERENCES households(id), parcels_this_year INTEGER',
        'The count can be worked out from collections; a stored copy drifts whenever a collection is added or corrected.',
        'parcels_this_year',
      ],
    ],
    twist:
      'The data protection officer says: "Delete a household’s records one year after their last collection."',
    twistOptions: [
      'Delete the household row and keep its collections for the statistics',
      'Find each household’s last collection date from collections, then delete that household together with its collections',
      'Add last_collected_on to households and keep it updated',
      'Keep everything: the statistics matter more',
    ],
    twistAnswer: 1,
    twistWhy:
      'The last collection date can be worked out from collections, so no copy is needed. Deleting the household alone would leave collections pointing at nothing; delete them together.',
  }),
  makeCase({
    id: 'five-a-side',
    tier: 3,
    title: 'Five-a-side league',
    brief:
      'A five-a-side league wants fixtures, results and top scorers. Sort what to store, review a larger draft model, then change it for a mid-season rule.',
    client: {
      name: 'Dev, league organiser',
      product: 'fixtures, scores, the league table and top scorers',
    },
    stories: [
      'As a captain, I register my team and its players.',
      'As Dev, I schedule each match between two teams and assign a referee.',
      'As a referee, I record each goal: who scored and in which minute.',
      'As anyone, I can see the league table and the top scorers.',
    ],
    nouns: [
      ['n1', 'entity', 'Match', 'Many matches, each between two teams.'],
      ['n2', 'field', 'Kick-off time', 'One detail about a match.'],
      [
        'n3',
        'skip',
        'League points',
        'Worked out from match results; storing them separately lets the table go wrong.',
      ],
      ['n4', 'entity', 'Player', 'Many players, each in a team and scoring goals.'],
      ['n5', 'skip', 'Player’s home address', 'Nothing in the league needs it.'],
      ['n6', 'entity', 'Goal', 'Each goal is a record: who, which match, which minute.'],
      ['n7', 'field', 'Shirt number', 'One detail about a player.'],
      ['n8', 'entity', 'Team', 'Several teams, each with many players and matches.'],
      ['n9', 'entity', 'Referee', 'Several referees, each running many matches.'],
      [
        'n10',
        'skip',
        'Player’s national insurance number',
        'A serious privacy risk with no use in a league.',
      ],
    ],
    draft: [
      [
        'l1',
        'not-needed',
        'players: id INTEGER PRIMARY KEY, team_id INTEGER REFERENCES teams(id), name TEXT NOT NULL, shirt_number INTEGER, home_address TEXT',
        'No story needs where a player lives.',
        'home_address',
      ],
      [
        'l2',
        'sound',
        'teams: id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, captain_email TEXT',
        'An ID, a unique team name, and how to reach the captain.',
      ],
      [
        'l3',
        'link-wrong-side',
        'referees: id INTEGER PRIMARY KEY, name TEXT NOT NULL, match_id INTEGER REFERENCES matches(id)',
        'A referee runs many matches but this points at one; matches need referee_id instead.',
        'match_id',
      ],
      [
        'l4',
        'copied-data',
        'league_table: team_id INTEGER PRIMARY KEY REFERENCES teams(id), points INTEGER, goal_difference INTEGER',
        'Points and goal difference can be worked out from matches and goals; a stored table goes wrong after any corrected score.',
        'points',
      ],
      [
        'l5',
        'no-key',
        'goals: match_id INTEGER REFERENCES matches(id), player_id INTEGER REFERENCES players(id), minute INTEGER',
        'Two goals by one player in the same minute would be identical rows that cannot be told apart or corrected.',
      ],
      [
        'l6',
        'wrong-type',
        'matches: id INTEGER PRIMARY KEY, home_team_id INTEGER REFERENCES teams(id), away_team_id INTEGER REFERENCES teams(id), kicks_off TEXT, pitch TEXT',
        'A kick-off time as text cannot be sorted into a fixture list reliably. Use DATETIME.',
        'kicks_off',
      ],
    ],
    twist:
      'Dev: "Players sometimes move to another team mid-season, and their goals must still count for the team they scored for."',
    twistOptions: [
      'Update team_id on the player: their goals move with them',
      'Store the player’s team history as a text list on players',
      'Add team_id to each goal: the team the player scored for at the time',
      'Delete the player and register them again in the new team',
    ],
    twistAnswer: 2,
    twistWhy:
      'Which team a goal counted for is a fact about that goal, fixed at the time; it is not a copy of the player’s current team. Updating the player would move old goals to the new team.',
  }),
];

/** The learner's own-project fields: New case and practice never clear them, and they are scored only in Own project mode. */
export const MODEL_OWN_FIELDS: readonly string[] = ['entities', 'result'];
