import { CSS_PROPERTIES, HTML_ELEMENTS } from './frontend-reference-content.js';
import { FEATURE_ENTRIES } from './resource-app-features.js';
import { MOTION_ENTRIES } from './resource-motion.js';
import { ERROR_ENTRIES, WRONG_ENTRIES } from './resource-problems.js';
import { AI_ENTRIES, EDITOR_ENTRIES, GAME_ENTRIES, CRYPTO_ENTRIES } from './resource-settings.js';
import { WORD_ENTRIES } from './resource-tech-words.js';

/** How big the job is: one part of an app, several parts, or a whole new service with rules. */
export type FeatureSize = 'small' | 'medium' | 'large';

export interface ResourceEntry {
  readonly id: string;
  readonly name: string;
  readonly group: string;
  /** Other names, and the words people use when they do not know the name. Searched too. */
  readonly aka: readonly string[];
  readonly what: string;
  readonly useWhen: string;
  /** A sentence to copy into a prompt. Square brackets mark what to fill in. */
  readonly say?: string;
  /** Advice for the prompt (HTML and CSS entries). */
  readonly tip?: string;
  /** A similar thing, and how to tell them apart. */
  readonly mixUp?: string;
  readonly code?: string;
  /** A design fault in the words people use for it. Searched too. */
  readonly symptom?: string;
  /** What an error looks like on the screen. Searched too. */
  readonly message?: string;
  /** An everyday comparison. */
  readonly like?: string;
  readonly size?: FeatureSize;
  /** What a feature needs behind the scenes. */
  readonly needs?: string;
  /** What people often forget about a feature. */
  readonly forget?: string;
  /** The first thing to check for an error, or a good value for a setting. */
  readonly tryFirst?: string;
}

export type ResourceShelfId =
  | 'parts'
  | 'sections'
  | 'layout'
  | 'style'
  | 'states'
  | 'motion'
  | 'icons'
  | 'wrong'
  | 'words'
  | 'features'
  | 'errors'
  | 'html'
  | 'css'
  | 'ai'
  | 'editors'
  | 'games'
  | 'crypto';

export interface ResourceShelf {
  readonly id: ResourceShelfId;
  readonly title: string;
  readonly summary: string;
  readonly entries: readonly ResourceEntry[];
}

type Row = readonly [
  id: string,
  name: string,
  aka: string,
  what: string,
  useWhen: string,
  say: string,
  mixUp?: string,
];

const group = (title: string, rows: readonly Row[]): ResourceEntry[] =>
  rows.map(([id, name, aka, what, useWhen, say, mixUp]) => ({
    id,
    name,
    group: title,
    aka: aka.split(', '),
    what,
    useWhen,
    say,
    ...(mixUp ? { mixUp } : {}),
  }));

const parts = [
  ...group('Getting around', [
    [
      'navbar',
      'Navigation bar',
      'navbar, top bar, top menu',
      'The strip across the top with the logo, the main links and often one button.',
      'People need to reach the main pages from anywhere.',
      'Add a navigation bar with the logo on the left, links to [Features, Pricing, Help] and a “Sign up” button on the right.',
    ],
    [
      'sidebar',
      'Sidebar',
      'side menu, left menu, side navigation',
      'A column of links down one side of the screen.',
      'An app has more sections than fit in a top bar.',
      'Put the navigation in a left sidebar, 240px wide. Highlight the current page and let people collapse it to icons.',
      'A drawer slides in over the page and goes away. A sidebar stays.',
    ],
    [
      'tabs',
      'Tabs',
      'tab bar, switch between views',
      'A row of labels that swaps the content below without leaving the page.',
      'Two to six views belong to the same thing.',
      'Split the profile page into tabs: [Overview, Activity, Settings]. Underline the selected tab.',
      'A segmented control picks one option or filter. Tabs switch between views.',
    ],
    [
      'breadcrumb',
      'Breadcrumb',
      'path at the top, where am I links',
      'A small trail of links that shows where the page sits, such as Home / Projects / Website.',
      'Pages are nested two or more levels deep.',
      'Add a breadcrumb above the page title. Every step except the current page is a link.',
    ],
    [
      'hamburger-menu',
      'Hamburger menu',
      'three lines button, mobile menu, burger',
      'A three-line button that opens the hidden navigation.',
      'The links no longer fit, usually on a phone.',
      'Below 768px, hide the links behind a hamburger menu that opens a full-height drawer.',
      'A kebab menu (three dots) opens actions for one item, not the site navigation.',
    ],
    [
      'pagination',
      'Pagination',
      'page numbers, next and previous',
      'Numbered links that split a long list into pages.',
      'A list is long and people want to come back to the same place.',
      'Show 20 rows per page with pagination below the table, and keep the page number in the URL.',
      'Infinite scroll loads more as you reach the bottom. Pagination waits for a click.',
    ],
    [
      'stepper',
      'Stepper',
      'wizard steps, progress steps, checkout steps',
      'Numbered steps that show how far along a process is.',
      'A task has three or more stages in a fixed order.',
      'Show the checkout as a stepper: 1 Address, 2 Delivery, 3 Payment. Tick the finished steps.',
    ],
    [
      'command-palette',
      'Command palette',
      'quick search, Ctrl K box, jump to',
      'A search box that opens over the app and jumps to any screen or action.',
      'An app has many screens and regular users like the keyboard.',
      'Add a command palette on Ctrl K that searches pages and actions, with arrow keys and Enter to pick.',
    ],
  ]),
  ...group('Buttons and choices', [
    [
      'primary-button',
      'Primary button',
      'main button, call to action, CTA, coloured button',
      'The one filled button for the most important action.',
      'There is one thing you most want people to do.',
      'Make “Save changes” the only primary button on this screen. Every other action is a secondary button.',
    ],
    [
      'secondary-button',
      'Secondary button',
      'outline button, ghost button, quiet button',
      'A button with a border or no fill, for actions that matter less.',
      'An action sits next to the primary button, such as Cancel.',
      'Show “Cancel” as an outlined secondary button to the left of the primary button.',
      'An outline button has a border. A ghost button has none until you point at it.',
    ],
    [
      'icon-button',
      'Icon button',
      'button with only a picture, small square button',
      'A button that shows an icon and no text.',
      'The icon is widely known and space is tight.',
      'Use icon buttons for edit and delete in each row. Give each one a tooltip and an accessible name.',
    ],
    [
      'fab',
      'Floating action button',
      'FAB, round plus button, button in the corner',
      'A round button that stays in the bottom corner while the page scrolls.',
      'A phone screen has one main action, such as “New note”.',
      'On phones, add a floating action button with a plus icon in the bottom-right corner that creates a note.',
    ],
    [
      'dropdown-menu',
      'Dropdown menu',
      'options menu, list that opens from a button',
      'A short list of actions that opens under a button.',
      'Several actions would clutter the screen.',
      'Put Rename, Duplicate and Delete in a dropdown menu behind the three-dot button on each card.',
      'A select is a form field that stores a choice. A dropdown menu runs an action.',
    ],
    [
      'segmented-control',
      'Segmented control',
      'button group, day week month switch',
      'Two to five joined buttons where exactly one is on.',
      'People switch a setting or filter and should see every option.',
      'Add a segmented control above the chart to switch between Day, Week and Month.',
    ],
    [
      'toggle',
      'Toggle switch',
      'on off switch, slider switch',
      'A switch that turns one setting on or off at once.',
      'The change takes effect right away, without a Save button.',
      'Use a toggle switch for “Email notifications” and save the change as soon as it is flipped.',
      'A checkbox waits for the form to be sent. A toggle acts at once.',
    ],
    [
      'checkbox',
      'Checkbox',
      'tick box, check mark square',
      'A square that can be ticked; several can be ticked together.',
      'People can pick any number of options, or must agree to something.',
      'List the toppings as checkboxes so people can choose more than one.',
    ],
    [
      'radio',
      'Radio buttons',
      'round options, pick only one',
      'Round options where choosing one clears the others.',
      'There are two to five options and only one can be chosen.',
      'Show the three delivery options as radio buttons with “Standard” already selected.',
    ],
  ]),
  ...group('Typing and picking', [
    [
      'text-field',
      'Text field',
      'input, text box, form field',
      'A box for one line of text, with a label above it.',
      'You need a short answer, such as a name or email.',
      'Add a text field labelled “Work email” with the label above, a hint below and a clear error message.',
      'A placeholder is the grey example inside the box. It disappears, so it cannot replace the label.',
    ],
    [
      'text-area',
      'Text area',
      'big text box, message box, multi-line input',
      'A taller box for several lines of text.',
      'The answer can be longer than one line.',
      'Use a text area, 5 lines tall, for the message, with a character count below.',
    ],
    [
      'search-bar',
      'Search bar',
      'search box, find field',
      'A field with a magnifying glass that finds things as you type.',
      'There is more content than people can scan.',
      'Add a search bar above the list that filters as people type, with a clear button and a “no results” message.',
    ],
    [
      'select',
      'Select',
      'dropdown list, picker, drop-down field',
      'A field that opens a list and stores one choice.',
      'There are more than about five options.',
      'Use a select for the country, with typing to filter the list.',
    ],
    [
      'date-picker',
      'Date picker',
      'calendar field, choose a date',
      'A field that opens a small calendar.',
      'People choose a date near today.',
      'Add a date picker for the start date and block dates in the past.',
    ],
    [
      'range-slider',
      'Slider',
      'range, drag handle, volume control',
      'A handle dragged along a line to set a value.',
      'A rough value is enough, such as volume or a price limit.',
      'Add a slider for the maximum price from 0 to 500, and show the current value beside it.',
    ],
    [
      'dropzone',
      'File upload area',
      'dropzone, drag and drop box, upload box',
      'A dashed box where files can be dropped or chosen.',
      'People add files or pictures.',
      'Add a drag-and-drop upload area that accepts PNG and JPG up to 5 MB and lists each file with its progress.',
    ],
  ]),
  ...group('Showing content', [
    [
      'card',
      'Card',
      'box, tile, panel',
      'A bordered box that groups everything about one item.',
      'You show a set of similar things, such as projects or products.',
      'Show each project as a card with a picture, title, one-line summary and status badge. The whole card is clickable.',
    ],
    [
      'data-table',
      'Table',
      'grid of rows and columns, data table, spreadsheet view',
      'Rows and columns that line up so values can be compared.',
      'People compare the same details across many items.',
      'Show the orders in a table with columns Order, Customer, Date and Total. Right-align the numbers and make the headers sortable.',
    ],
    [
      'list-row',
      'List row',
      'list item, line in a list',
      'One line in a list, often with a picture, two lines of text and an action.',
      'Items are read from top to bottom, such as messages.',
      'Show the messages as list rows: avatar, sender, one-line preview and time on the right.',
    ],
    [
      'badge',
      'Badge',
      'status label, small coloured label, notification dot',
      'A tiny label or number that shows status or a count.',
      'One word or number says enough, such as Paid or 3.',
      'Add a status badge to each invoice: green “Paid”, amber “Due”, red “Overdue”.',
      'A badge only shows something. A chip can be clicked or removed.',
    ],
    [
      'chip',
      'Chip',
      'tag, pill, filter pill',
      'A small rounded label that can be selected or removed.',
      'People filter by tags, or add several values to a field.',
      'Show the active filters as chips above the results, each with a small × to remove it.',
    ],
    [
      'avatar',
      'Avatar',
      'profile picture, round photo, user circle',
      'A small round picture or initials that stand for a person.',
      'It helps to see who did something.',
      'Show a 32px avatar beside each comment, with the person’s initials when there is no photo.',
    ],
    [
      'accordion',
      'Accordion',
      'expandable list, click to open answer, collapse',
      'Stacked headings that open to show their content.',
      'People need only one or two answers out of many.',
      'Show the FAQ as an accordion with all answers closed at first and a chevron that turns when one opens.',
    ],
    [
      'carousel',
      'Carousel',
      'image slider, slideshow, swipe gallery',
      'A row of slides seen one or a few at a time.',
      'There are several pictures of the same thing.',
      'Add a carousel for the product photos with arrows, dots and swipe. Do not move it automatically.',
    ],
    [
      'progress-bar',
      'Progress bar',
      'loading bar, completion bar',
      'A bar that fills to show how much is done.',
      'You know how far along something is.',
      'Show a progress bar with “6 of 10 lessons” beside it.',
      'A spinner means “working” without saying how long.',
    ],
  ]),
  ...group('Messages and overlays', [
    [
      'modal',
      'Modal',
      'dialog, popup, pop-up window, lightbox',
      'A box over the page that must be answered or closed first.',
      'A decision cannot wait, such as confirming a delete.',
      'Ask for confirmation in a modal: title “Delete project?”, one sentence on what is lost, then Cancel and a red Delete button. Escape closes it.',
      'A toast does not block the page. A modal does.',
    ],
    [
      'drawer',
      'Drawer',
      'side panel, slide-over, panel that slides in',
      'A panel that slides in from an edge over the page.',
      'People need details or a form without losing their place.',
      'Open the order details in a drawer from the right, 420px wide, with the list still visible behind it.',
    ],
    [
      'bottom-sheet',
      'Bottom sheet',
      'panel from the bottom, mobile popup',
      'A panel that slides up from the bottom of a phone screen.',
      'A phone needs a short list of choices within thumb reach.',
      'On phones, open the filters in a bottom sheet that can be dragged down to close.',
    ],
    [
      'toast',
      'Toast',
      'snackbar, small popup message, notification in the corner',
      'A short message that appears in a corner and leaves by itself.',
      'You confirm something that already worked.',
      'After saving, show a toast at the bottom right that says “Changes saved” for 4 seconds, with an Undo button.',
      'A banner stays at the top until it is dealt with.',
    ],
    [
      'banner',
      'Banner',
      'alert bar, announcement strip, notice across the top',
      'A full-width message at the top of the page.',
      'Everyone needs to know something, such as planned downtime.',
      'Show a yellow banner above the navigation: “Payments are paused until 14:00”, with a close button.',
    ],
    [
      'tooltip',
      'Tooltip',
      'hover text, hint bubble',
      'A tiny label that appears when you point at or focus something.',
      'An icon or short label needs a few extra words.',
      'Give every icon button a tooltip that also appears on keyboard focus.',
      'A popover opens on click and can hold buttons. A tooltip holds only a few words.',
    ],
    [
      'popover',
      'Popover',
      'small floating box, click bubble',
      'A small floating box attached to what was clicked.',
      'A few controls or details belong to one spot on the page.',
      'Open the colour choices in a popover under the button. Close it on an outside click or Escape.',
    ],
  ]),
];

const sections = [
  ...group('Landing page', [
    [
      'hero',
      'Hero section',
      'big top part, headline area, first screen',
      'The large opening area: a headline, one sentence and a main button.',
      'Every landing page. It says what this is and what to do next.',
      'Build a hero section: headline “[promise in under 8 words]”, one supporting sentence, a primary button “[action]” and a product screenshot on the right.',
    ],
    [
      'logo-strip',
      'Logo strip',
      'logo cloud, trusted by, customer logos',
      'One row of grey logos of customers or partners.',
      'You have real customers to show, right under the hero.',
      'Add a logo strip under the hero: “Used by teams at” and five logos in one grey tone at the same height.',
    ],
    [
      'feature-grid',
      'Feature grid',
      'three boxes with icons, features section',
      'Equal boxes, each with an icon, a short title and one sentence.',
      'You explain three to six benefits of equal weight.',
      'Add a feature grid with 3 columns on desktop and 1 on phones. Each box has an icon, a 3-word title and one sentence.',
    ],
    [
      'bento-grid',
      'Bento grid',
      'boxes of different sizes, Apple-style grid',
      'Boxes of different sizes that fit together like a lunch box.',
      'Some features matter more and deserve a bigger box.',
      'Show the features as a bento grid: one large box for [main feature] and four small boxes, all with the same gap and corner radius.',
    ],
    [
      'testimonials',
      'Testimonials',
      'customer quotes, reviews, social proof',
      'Quotes from real customers with their name and role.',
      'Visitors need proof from people like them.',
      'Add a testimonials section with three quote cards, each with a photo, name and company. Leave placeholders; do not invent quotes.',
    ],
    [
      'stats-row',
      'Stats row',
      'big numbers, metrics strip',
      'Three or four large numbers with a short label under each.',
      'You have real numbers worth showing.',
      'Add a stats row with three large numbers and small labels. Use placeholders until I give you the real numbers.',
    ],
    [
      'pricing-table',
      'Pricing section',
      'plans, price cards, tiers',
      'Plans side by side with a price, a feature list and a button.',
      'There are two to four plans to compare.',
      'Build a pricing section with three plan cards. Mark the middle one “Most popular” and line up the buttons.',
    ],
    [
      'faq',
      'FAQ section',
      'common questions, questions and answers',
      'Common questions with short answers.',
      'The same doubts stop people from buying or signing up.',
      'Add an FAQ section near the end of the page with six questions in an accordion.',
    ],
    [
      'cta-section',
      'Call-to-action section',
      'CTA band, final sign-up strip',
      'A bold strip near the end that repeats the main action.',
      'Someone has read to the bottom and needs a button there.',
      'End the page with a full-width call-to-action section: one short line and the same primary button as the hero.',
    ],
    [
      'site-footer',
      'Footer',
      'bottom of the page, links at the bottom',
      'The last block, with links, contact and legal details.',
      'Every public page.',
      'Add a footer with three columns of links, then a thin line and the copyright text below.',
    ],
  ]),
  ...group('App screens', [
    [
      'login-form',
      'Sign-in form',
      'login page, log in box',
      'A small form for email and password, with a way to reset it.',
      'People have accounts.',
      'Build a centred sign-in card: email, password with a show button, “Forgot password?” and one primary button.',
    ],
    [
      'dashboard',
      'Dashboard',
      'overview page, admin home, stats screen',
      'A screen that sums things up with key numbers, charts and recent activity.',
      'People check how things are going at a glance.',
      'Build a dashboard: four stat cards on top, one line chart below, then a table of the latest 10 orders.',
    ],
    [
      'settings-page',
      'Settings page',
      'preferences, account options',
      'Grouped options with a label, a short explanation and a control.',
      'People change how the app works for them.',
      'Build a settings page with sections [Profile, Notifications, Security]. Each row has a label and hint on the left and the control on the right.',
    ],
    [
      'kanban',
      'Kanban board',
      'Trello board, columns with cards, task board',
      'Columns for each stage, with cards that move between them.',
      'Work passes through stages such as To do, Doing and Done.',
      'Build a kanban board with three columns. Cards can be dragged between them and also moved with the keyboard.',
    ],
    [
      'chat-view',
      'Chat view',
      'message bubbles, conversation screen',
      'Messages in bubbles with an input fixed at the bottom.',
      'People talk to each other or to an AI.',
      'Build a chat view: my messages on the right, replies on the left, the input fixed at the bottom, and scroll to the newest message.',
    ],
    [
      'feed',
      'Feed',
      'timeline, news stream, activity list',
      'A stream of posts with the newest first.',
      'New items arrive often and people browse them.',
      'Show the activity as a feed, newest first, grouped by day, with a “Load more” button.',
    ],
  ]),
];

const layout = [
  ...group('Page layouts', [
    [
      'centered-column',
      'Centred column',
      'narrow page, content in the middle, container',
      'Content in one column with empty space on both sides.',
      'People read text, such as an article.',
      'Keep the article in a centred column, at most 680px wide.',
    ],
    [
      'two-column',
      'Two-column layout',
      'side by side, split in two',
      'Two blocks next to each other.',
      'A picture explains the text beside it.',
      'Use two columns: text on the left, image on the right. Stack them on phones with the text first.',
    ],
    [
      'split-screen',
      'Split screen',
      'half and half page',
      'Two halves that each fill the full height.',
      'A sign-up page needs a form and a strong picture.',
      'Make the sign-up page a split screen: the form on the left half, a full-height image on the right half.',
    ],
    [
      'sidebar-layout',
      'Sidebar layout',
      'app shell, menu on the left and content on the right',
      'A fixed side menu and a wide content area that scrolls.',
      'You build an app rather than a website.',
      'Use a sidebar layout: fixed 240px menu on the left, and only the content area scrolls.',
    ],
    [
      'card-grid',
      'Card grid',
      'gallery, boxes in rows',
      'Cards in even rows and columns.',
      'There are many equal items to browse.',
      'Show the products in a card grid: 4 columns on desktop, 2 on tablet, 1 on phones, with a 16px gap.',
    ],
    [
      'masonry',
      'Masonry layout',
      'Pinterest layout, uneven grid',
      'Columns of items with different heights that fit closely together.',
      'Pictures have different shapes.',
      'Show the photos in a masonry layout with 3 columns and keep each photo’s own shape.',
    ],
    [
      'list-detail',
      'List and detail',
      'master-detail, email layout, list on the left',
      'A list on one side; the chosen item opens on the other.',
      'People move through many items quickly, as in email.',
      'Use a list-and-detail layout: messages on the left, the selected message on the right. On phones, open it as a new screen.',
    ],
    [
      'sticky-header',
      'Sticky header',
      'menu that stays on top, fixed bar',
      'A bar that stays at the top while the page scrolls.',
      'People need the menu or the column names on a long page.',
      'Make the header sticky and add a thin bottom border once the page has scrolled.',
    ],
    [
      'full-bleed',
      'Full-bleed',
      'edge to edge, full width image',
      'A picture or colour that runs to both edges of the screen.',
      'A section should stand out from the centred content.',
      'Make the photo full-bleed and keep the text inside the normal content width.',
    ],
  ]),
  ...group('Spacing words', [
    [
      'padding-word',
      'Padding',
      'space inside, inner space',
      'The space between a box’s edge and what is inside it.',
      'Text feels squeezed against a border.',
      'Increase the padding inside the cards from 12px to 20px on all sides.',
      'Margin is the space outside the box.',
    ],
    [
      'margin-word',
      'Margin',
      'space outside, outer space',
      'The space around the outside of a box.',
      'Two blocks sit too close together.',
      'Add a 48px margin above each section heading.',
      'Padding is the space inside the box.',
    ],
    [
      'gap-word',
      'Gap',
      'gutter, space between items',
      'The equal space between items in a row or grid.',
      'The items in a group should be evenly spaced.',
      'Use the same 16px gap between all cards, across and down.',
    ],
    [
      'alignment',
      'Alignment',
      'line up, left edge, centred',
      'Whether things share the same edge or centre line.',
      'Something looks slightly off and you cannot say why.',
      'Left-align the title, text and button to the same edge. Nothing in this section is centred.',
    ],
  ]),
  ...group('Screen sizes', [
    [
      'responsive',
      'Responsive design',
      'works on phone, fits every screen',
      'One page that rearranges itself to fit any screen.',
      'Always. Many visitors use a phone.',
      'Make this page responsive. Check it at 375px, 768px and 1280px wide, with no sideways scrolling.',
    ],
    [
      'breakpoint',
      'Breakpoint',
      'screen width where the layout changes',
      'The width at which the layout switches.',
      'You say exactly when columns should stack.',
      'Add a breakpoint at 768px: below it, the three columns become one.',
    ],
    [
      'mobile-first',
      'Mobile-first',
      'phone version first',
      'Designing the phone layout first, then adding room for larger screens.',
      'Most of your visitors use a phone.',
      'Build this mobile-first: one column by default, and add columns from 768px up.',
    ],
  ]),
];

const style = [
  ...group('Overall looks', [
    [
      'minimal',
      'Minimal',
      'clean, simple, lots of white',
      'Few colours, much empty space and nothing without a purpose.',
      'The content should do the talking.',
      'Use a minimal style: white background, one accent colour, generous spacing, no shadows and no decoration.',
    ],
    [
      'flat',
      'Flat design',
      'no shadows, plain colours',
      'Solid colours and simple shapes without shadows or shine.',
      'You want a clear, friendly look.',
      'Use flat design: solid fills, no gradients, no shadows, simple icons.',
    ],
    [
      'glassmorphism',
      'Glassmorphism',
      'frosted glass, blurry see-through panel',
      'See-through panels that blur what is behind them.',
      'A panel floats over a colourful picture.',
      'Give the panel a glassmorphism look: 60% transparent white, 16px background blur and a thin light border. Keep the text easy to read.',
    ],
    [
      'neumorphism',
      'Neumorphism',
      'soft 3D, pressed-in buttons, soft UI',
      'Shapes that look pushed out of the background with two soft shadows.',
      'A small playful control. Avoid it for whole apps, because the contrast is low.',
      'Style the dial with neumorphism: same colour as the background, a light shadow at the top left and a dark one at the bottom right.',
    ],
    [
      'brutalist',
      'Neo-brutalism',
      'bold borders, hard shadows, loud blocks',
      'Thick black borders, hard shadows and strong flat colours.',
      'A brand wants to look bold and informal.',
      'Use a neo-brutalist style: 3px black borders, hard 6px shadows without blur, bright flat fills and heavy type.',
    ],
    [
      'editorial',
      'Editorial',
      'magazine style, newspaper look',
      'Large serif headlines, narrow text and careful spacing, like a magazine.',
      'Stories, essays or premium products.',
      'Use an editorial style: large serif headlines, a narrow text column, thin dividing lines and few colours.',
    ],
    [
      'dark-mode',
      'Dark mode',
      'black theme, night mode',
      'Light text on a dark background.',
      'People work for long hours or at night.',
      'Add dark mode with a very dark grey background, not pure black, and softer white text. Check the contrast of every colour.',
    ],
  ]),
  ...group('Shape and depth', [
    [
      'rounded-corners',
      'Rounded corners',
      'border radius, soft corners, curved edges',
      'How round the corners of a box are.',
      'You want a softer look, or a sharper one with less.',
      'Use a 12px corner radius on cards and 8px on buttons, everywhere.',
    ],
    [
      'pill',
      'Pill shape',
      'fully round button, capsule',
      'A shape with completely round ends.',
      'Chips, badges or friendly buttons.',
      'Make the filter buttons pill-shaped.',
    ],
    [
      'drop-shadow',
      'Shadow',
      'drop shadow, elevation, floating look',
      'A soft dark edge that makes something look raised.',
      'Something floats above the page, such as a menu.',
      'Give only menus and modals a soft shadow. Cards get a thin border instead.',
    ],
    [
      'divider',
      'Divider',
      'thin line, separator, hairline',
      'A thin line between groups.',
      'Space alone does not separate two groups.',
      'Separate the rows with 1px light grey dividers and remove the boxes around them.',
    ],
    [
      'gradient',
      'Gradient',
      'colour fade, two colours blending',
      'One colour fading into another.',
      'One area needs energy, such as the hero background.',
      'Use a subtle gradient from [colour] to [colour], top to bottom, on the hero background only.',
    ],
  ]),
  ...group('Colour and emphasis', [
    [
      'accent-colour',
      'Accent colour',
      'brand color, highlight color, accent color',
      'The one strong colour saved for actions and highlights.',
      'People should see at once what they can click.',
      'Use [#F2B544] as the accent colour for primary buttons, links and the selected tab only. Everything else stays neutral.',
    ],
    [
      'neutral-palette',
      'Neutral colours',
      'greys, grays, background colors',
      'The greys, whites or beiges that cover most of the screen.',
      'You want the accent colour to stand out.',
      'Build the screen from five warm greys and one accent colour.',
    ],
    [
      'contrast',
      'Contrast',
      'hard to read text, light grey on white',
      'How different the text is from its background.',
      'Text is hard to read.',
      'Raise the contrast of the grey text to at least 4.5 to 1 against its background.',
    ],
    [
      'visual-hierarchy',
      'Visual hierarchy',
      'what you see first, nothing stands out',
      'Size, weight and colour that show what matters most.',
      'Everything on the screen shouts equally.',
      'Fix the visual hierarchy: the total is the first thing people see, then the due date. Make the rest smaller and grey.',
    ],
    [
      'whitespace',
      'Whitespace',
      'breathing room, empty space, crowded',
      'Empty space that separates and calms things.',
      'A screen feels crowded.',
      'Add more whitespace: double the space between sections and keep the space inside each group as it is.',
    ],
    [
      'density',
      'Density',
      'compact, spacious, tight rows',
      'How much fits on the screen at once.',
      'Experts want more rows; beginners want more room.',
      'Use a compact density for this table: 32px rows and 13px text.',
    ],
  ]),
  ...group('Text', [
    [
      'heading-levels',
      'Heading and subheading',
      'title, H1, H2, big text',
      'Titles in clear steps of size.',
      'A page has sections people scan.',
      'Use one page heading at 32px, section headings at 20px and body text at 16px.',
    ],
    [
      'eyebrow',
      'Eyebrow text',
      'small text above the title, kicker, overline',
      'A tiny label above a heading.',
      'A heading needs a category or context.',
      'Add an eyebrow above the headline in 12px capitals: “NEW IN 2.0”.',
    ],
    [
      'caption-text',
      'Caption',
      'small grey text, helper text',
      'Small, quieter text that supports something else.',
      'You explain a picture, number or field.',
      'Add a 13px grey caption under the chart that names the source.',
    ],
    [
      'serif-sans',
      'Serif and sans-serif',
      'font with little feet, plain font',
      'Serif letters have small feet. Sans-serif letters are plain.',
      'You describe the feeling of the text.',
      'Use a serif font for headlines and a plain sans-serif font for everything else.',
    ],
    [
      'monospace',
      'Monospace',
      'code font, typewriter font, technical look',
      'Every letter has the same width.',
      'Code, IDs or a technical look.',
      'Set order numbers and code in a monospace font.',
    ],
    [
      'truncation',
      'Truncation',
      'text cut off, ellipsis, shortened text',
      'Long text cut short, ending in three dots.',
      'A long name would break the layout.',
      'Cut long titles to one line with an ellipsis and show the full title in a tooltip.',
    ],
  ]),
];

const states = [
  ...group('When people use it', [
    [
      'hover-state',
      'Hover state',
      'when the mouse is over it, highlight on mouse',
      'How something looks while the mouse is on it.',
      'Anything that can be clicked.',
      'Add a hover state to the cards: a slightly lighter background and a stronger border. Nothing moves.',
    ],
    [
      'focus-ring',
      'Focus ring',
      'outline when tabbing, keyboard highlight',
      'The outline around the control the keyboard is on.',
      'Always. Keyboard users cannot work without it.',
      'Show a visible 2px focus ring on every button, link and field when people use the keyboard.',
    ],
    [
      'pressed-state',
      'Pressed state',
      'active state, while clicking',
      'How a button looks at the moment it is pressed.',
      'A button should feel as if it reacts.',
      'Make the button slightly darker while it is pressed.',
    ],
    [
      'selected-state',
      'Selected state',
      'current item, chosen, active tab',
      'Marks the item that is chosen now.',
      'Menus, tabs and lists.',
      'Show the selected row with an accent bar on the left and a tinted background, not by colour alone.',
    ],
    [
      'disabled-state',
      'Disabled state',
      'greyed out, cannot click',
      'A control that cannot be used yet.',
      'Something else must be done first.',
      'Disable “Continue” until both fields are valid, and say beside it what is still missing.',
    ],
  ]),
  ...group('While and after loading', [
    [
      'spinner',
      'Spinner',
      'loading circle, turning wheel',
      'A turning circle that means “working”.',
      'A short wait of unknown length.',
      'Show a spinner inside the button while saving, and block a second click.',
    ],
    [
      'skeleton',
      'Skeleton screen',
      'grey loading boxes, shimmer, placeholder blocks',
      'Grey shapes in the place of content that is still loading.',
      'A page or list loads and you know its shape.',
      'While the list loads, show five skeleton rows with the same height as the real rows.',
    ],
    [
      'empty-state',
      'Empty state',
      'nothing here yet, no data screen',
      'What people see when there is nothing to show.',
      'Every list, on the first day.',
      'Design an empty state for the projects page: a small icon, “No projects yet”, one sentence and a “Create project” button.',
    ],
    [
      'error-state',
      'Error state',
      'something went wrong message, red field',
      'Says what went wrong and what to do about it.',
      'Anything that can fail.',
      'When the email is wrong, turn the field border red and write below it what to fix. Keep what the person typed.',
    ],
    [
      'success-state',
      'Success state',
      'done message, green tick, confirmation',
      'Confirms that it worked and says what comes next.',
      'After something important, such as a payment.',
      'After payment, show a success screen with a tick, the order number and what happens next.',
    ],
  ]),
  ...group('Movement', [
    [
      'transition-word',
      'Transition',
      'smooth change, not sudden',
      'A short, smooth change between two looks.',
      'Something would otherwise jump.',
      'Add a 150ms ease-out transition to the background colour on hover.',
    ],
    [
      'fade-in',
      'Fade in',
      'appear slowly, show on scroll',
      'Something goes from invisible to visible.',
      'Content arrives and should not flash.',
      'Fade each section in once as it enters the screen, over 300ms, moving up by 12px.',
    ],
    [
      'reduced-motion',
      'Reduced motion',
      'turn off animation, motion sickness',
      'A system setting for people who want less movement.',
      'Any time you add animation.',
      'Respect the reduced-motion setting: turn off every movement and keep simple fades.',
    ],
  ]),
];

const icons = [
  ...group('Menus and arrows', [
    [
      'icon-hamburger',
      'Hamburger',
      'three lines, menu icon',
      'Three stacked lines.',
      'It opens the main menu.',
      'Use a hamburger icon for the mobile menu button.',
    ],
    [
      'icon-kebab',
      'Kebab',
      'three dots up and down, vertical dots',
      'Three dots on top of each other.',
      'It opens more actions for one item.',
      'Put a kebab icon at the right end of each row for more actions.',
    ],
    [
      'icon-meatballs',
      'Meatballs',
      'three dots side by side, ellipsis icon',
      'Three dots in a row.',
      'It opens more actions, often in a toolbar.',
      'Use a meatballs icon for “More” at the end of the toolbar.',
    ],
    [
      'icon-chevron',
      'Chevron',
      'small arrow head, down arrow in dropdown',
      'An arrow head without a line.',
      'Something opens, closes or goes deeper.',
      'Add a chevron that points down when closed and up when open.',
      'An arrow has a line and means “go”. A chevron means “open” or “next level”.',
    ],
    [
      'icon-arrow',
      'Arrow',
      'pointing line, go icon',
      'An arrow head with a line.',
      'It goes forward or back.',
      'Add a right arrow after the text “Read more”.',
    ],
    [
      'icon-external',
      'External link',
      'box with arrow, opens new tab',
      'An arrow leaving a box.',
      'A link opens another site.',
      'Add an external-link icon to links that open in a new tab.',
    ],
  ]),
  ...group('Actions', [
    [
      'icon-close',
      'Close',
      'X, cross, dismiss',
      'Two crossed lines.',
      'It closes or removes something.',
      'Add a close icon in the top-right corner of the modal.',
    ],
    [
      'icon-plus',
      'Plus',
      'add, new',
      'A plus sign.',
      'It adds or creates something.',
      'Put a plus icon before the text “New project”.',
    ],
    [
      'icon-check',
      'Check',
      'tick, done mark',
      'A tick.',
      'Something is done or chosen.',
      'Show a green check icon beside finished steps.',
    ],
    [
      'icon-search',
      'Magnifying glass',
      'search icon, loupe',
      'A round lens with a handle.',
      'It finds things.',
      'Put a magnifying-glass icon inside the search bar on the left.',
    ],
    [
      'icon-pencil',
      'Pencil',
      'edit icon',
      'A small pencil.',
      'It changes something.',
      'Use a pencil icon for the edit button.',
    ],
    [
      'icon-trash',
      'Trash can',
      'bin, delete icon, garbage',
      'A bin with a lid.',
      'It deletes something.',
      'Use a trash icon for delete, and ask before deleting.',
    ],
    [
      'icon-filter',
      'Filter',
      'funnel icon',
      'A funnel.',
      'It narrows down a list.',
      'Add a filter button with a funnel icon and the number of active filters.',
    ],
    [
      'icon-download',
      'Download',
      'save file, arrow down to line',
      'An arrow pointing down to a tray.',
      'It saves a file to the device.',
      'Add a download icon to the “Export CSV” button.',
    ],
    [
      'icon-share',
      'Share',
      'three connected dots, send to others',
      'Three dots joined by lines.',
      'It sends something to other people.',
      'Add a share icon that copies the link.',
    ],
  ]),
  ...group('Things and status', [
    [
      'icon-gear',
      'Gear',
      'cog, settings icon',
      'A toothed wheel.',
      'It opens the settings.',
      'Use a gear icon for Settings at the bottom of the sidebar.',
    ],
    [
      'icon-home',
      'House',
      'home icon',
      'A simple house.',
      'It goes to the start page.',
      'Use a house icon for Home in the sidebar.',
    ],
    [
      'icon-user',
      'Person',
      'account icon, profile icon',
      'A head and shoulders.',
      'It opens the account.',
      'Use a person icon for the account menu.',
    ],
    [
      'icon-bell',
      'Bell',
      'notifications icon',
      'A bell.',
      'It shows notifications.',
      'Add a bell icon with a small red dot when there is something new.',
    ],
    [
      'icon-eye',
      'Eye',
      'show password, view icon',
      'An open eye.',
      'It shows something hidden.',
      'Add an eye icon to the password field to show or hide the text.',
    ],
    [
      'icon-lock',
      'Padlock',
      'lock icon, secure, private',
      'A closed padlock.',
      'Something is private or locked.',
      'Show a padlock icon on plans the person cannot use yet.',
    ],
    [
      'icon-info',
      'Info',
      'i in a circle, help hint',
      'A letter i in a circle.',
      'It gives extra explanation.',
      'Add an info icon beside “Tax rate” with a tooltip.',
    ],
    [
      'icon-warning',
      'Warning',
      'triangle with exclamation mark, alert icon',
      'A triangle with an exclamation mark.',
      'Something needs attention.',
      'Show a warning icon beside payments that failed.',
    ],
  ]),
];

const html: ResourceEntry[] = HTML_ELEMENTS.map((entry) => ({
  id: entry.id,
  name: entry.tag,
  group: entry.category,
  aka: [],
  what: entry.purpose,
  useWhen: entry.useWhen,
  tip: entry.promptTip,
  code: entry.example,
}));

const css: ResourceEntry[] = CSS_PROPERTIES.map((entry) => ({
  id: entry.id,
  name: entry.property,
  group: entry.category,
  aka: [],
  what: entry.purpose,
  useWhen: entry.useWhen,
  tip: entry.promptTip,
  code: entry.example,
}));

export const RESOURCE_SHELVES: readonly ResourceShelf[] = [
  {
    id: 'parts',
    title: 'Screen parts',
    summary: 'Buttons, menus, cards and messages: the pieces every app is made of.',
    entries: parts,
  },
  {
    id: 'sections',
    title: 'Page sections',
    summary: 'The bigger blocks of a website or an app screen.',
    entries: sections,
  },
  {
    id: 'layout',
    title: 'Layout',
    summary: 'How things are arranged and spaced, on every screen size.',
    entries: layout,
  },
  {
    id: 'style',
    title: 'Style words',
    summary: 'Words for the look and feel: shape, colour and text.',
    entries: style,
  },
  {
    id: 'states',
    title: 'States',
    summary: 'How things look while they are used, loading, empty or wrong.',
    entries: states,
  },
  {
    id: 'motion',
    title: 'Transitions',
    summary: 'How things move. Point at a card to watch it, then try it yourself beside it.',
    entries: MOTION_ENTRIES,
  },
  {
    id: 'icons',
    title: 'Icons',
    summary: 'What the common little pictures are called.',
    entries: icons,
  },
  {
    id: 'wrong',
    title: 'What looks wrong',
    summary: 'The real name for “it looks weird”, with the fault and the fix side by side.',
    entries: WRONG_ENTRIES,
  },
  {
    id: 'words',
    title: 'Tech words',
    summary: 'Words that programs and AI answers use without explaining them.',
    entries: WORD_ENTRIES,
  },
  {
    id: 'features',
    title: 'App features',
    summary:
      'What you can ask for. Small is one part of an app, medium is several parts, large needs a new service or strict rules.',
    entries: FEATURE_ENTRIES,
  },
  {
    id: 'errors',
    title: 'Error messages',
    summary: 'What common errors mean, and what to check first. Never paste keys or passwords.',
    entries: ERROR_ENTRIES,
  },
  {
    id: 'html',
    title: 'HTML elements',
    summary: 'The tags a page is built from, with an example of each.',
    entries: html,
  },
  {
    id: 'css',
    title: 'CSS properties',
    summary: 'The settings that control how those tags look.',
    entries: css,
  },
  {
    id: 'ai',
    title: 'AI chat and agents',
    summary: 'What the settings of an AI chat or coding agent do.',
    entries: AI_ENTRIES,
  },
  {
    id: 'editors',
    title: 'Code editors',
    summary: 'Words and settings from editors such as VS Code and Cursor.',
    entries: EDITOR_ENTRIES,
  },
  {
    id: 'games',
    title: 'Games',
    summary: 'What the choices in the options menu of a game do.',
    entries: GAME_ENTRIES,
  },
  {
    id: 'crypto',
    title: 'Crypto',
    summary:
      'Words from wallets, swap pages and services such as Helius. Not advice on what to buy.',
    entries: CRYPTO_ENTRIES,
  },
];

const PICTURE_SHELVES: readonly ResourceShelfId[] = [
  'parts',
  'sections',
  'layout',
  'style',
  'states',
  'motion',
  'icons',
  'wrong',
];

/** Shelves whose cards show the meaning in words, because there is nothing to draw. */
export const isTextShelf = (id: ResourceShelfId): boolean =>
  !PICTURE_SHELVES.includes(id) && id !== 'errors' && id !== 'html' && id !== 'css';

export interface ResourceMatch {
  readonly shelf: ResourceShelf;
  readonly entry: ResourceEntry;
}

const designNames: ReadonlyMap<string, ResourceMatch> = new Map(
  RESOURCE_SHELVES.filter(({ id }) => id !== 'html' && id !== 'css').flatMap((shelf) =>
    shelf.entries.map((entry) => [entry.id, { shelf, entry }] as const),
  ),
);

/** A design name by its id. HTML and CSS entries are left out: some share an id with these. */
export const findDesignName = (id: string): ResourceMatch | undefined => designNames.get(id);

/**
 * Every entry that holds all the typed words. Matches in the name come first, then in the
 * other names, then in the explanation.
 */
export const searchResources = (query: string): readonly ResourceMatch[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const rank = (entry: ResourceEntry): number => {
    const fields = [
      entry.name,
      `${entry.aka.join(' ')} ${entry.symptom ?? ''} ${entry.message ?? ''}`,
      `${entry.what} ${entry.useWhen} ${entry.group}`,
    ];
    let text = '';
    for (const [index, field] of fields.entries()) {
      text += ` ${field.toLowerCase()}`;
      if (words.every((word) => text.includes(word))) return index;
    }
    return -1;
  };
  return RESOURCE_SHELVES.flatMap((shelf) =>
    shelf.entries.map((entry) => ({ shelf, entry, rank: rank(entry) })),
  )
    .filter((match) => match.rank >= 0)
    .sort((left, right) => left.rank - right.rank);
};

export const PROMPT_RULES: readonly { readonly title: string; readonly body: string }[] = [
  {
    title: 'Name the visible outcome',
    body: 'Describe what should be seen and where: “Keep the action beside the title on wide screens; stack it below the title on phones.”',
  },
  {
    title: 'Point to the exact target',
    body: 'Name the page, the part and its state. Ask the AI to look at the existing styles before editing.',
  },
  {
    title: 'Set boundaries',
    body: 'Say which colours, sizes and files to reuse, and what must not change. This stops a small style request from turning into a redesign.',
  },
  {
    title: 'Define “done”',
    body: 'Include a phone-sized screen, keyboard focus, readable contrast and a result you can check.',
  },
];

export const PROMPT_REWRITES: readonly {
  readonly weak: string;
  readonly clear: string;
  readonly names: string;
}[] = [
  {
    weak: 'Make a popup when it saves.',
    clear:
      'After saving, show a toast at the bottom right that says “Changes saved” and disappears after 4 seconds.',
    names: 'Toast',
  },
  {
    weak: 'The page looks too crowded.',
    clear:
      'Add more whitespace: 64px between sections and 20px padding inside the cards. Keep the text sizes as they are.',
    names: 'Whitespace, padding, card',
  },
  {
    weak: 'Make the top part nicer.',
    clear:
      'Improve the visual hierarchy of the hero section: a larger headline, one supporting sentence and a single primary button.',
    names: 'Hero section, visual hierarchy, primary button',
  },
  {
    weak: 'Put those three dots with the options.',
    clear:
      'Add a kebab icon button at the right end of each row that opens a dropdown menu with Rename and Delete.',
    names: 'Kebab, icon button, dropdown menu',
  },
  {
    weak: 'It looks broken while loading.',
    clear:
      'While the list loads, show five skeleton rows with the same height as the real rows, so nothing jumps.',
    names: 'Skeleton screen, list row',
  },
];
