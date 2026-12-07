import type { LabCase } from './lab-engine.js';

export type ProjectRole =
  | 'Your code'
  | 'Config'
  | 'Docs'
  | 'Tests'
  | "Generated (don't edit)"
  | "Downloaded (don't edit)"
  | 'Secret (never share)';

export interface ProjectFile {
  readonly type: 'file';
  readonly content: string;
}

export interface ProjectFolder {
  readonly type: 'dir';
  readonly children: Record<string, ProjectFile | ProjectFolder>;
}

export type ProjectNode = ProjectFile | ProjectFolder;

export interface ProjectTicket {
  readonly id: string;
  readonly prompt: string;
  readonly trap?: boolean;
  readonly answerFiles: readonly string[];
  readonly evidenceLine: number;
  readonly evidenceText: string;
  readonly why: string;
  readonly noFileReason?: string;
}

export interface ProjectCaseKey {
  readonly labels: Readonly<Record<string, ProjectRole>>;
  readonly twist: ProjectTicket;
  readonly strongWork: string;
}

export interface ProjectCase extends LabCase {
  readonly tree: ProjectFolder;
  readonly tickets: readonly ProjectTicket[];
  readonly key: ProjectCaseKey;
}

const file = (content: string): ProjectFile => ({ type: 'file', content });
const dir = (children: Record<string, ProjectFile | ProjectFolder>): ProjectFolder => ({
  type: 'dir',
  children,
});

const keyText = (item: {
  readonly title: string;
  readonly brief: string;
  readonly tickets: readonly ProjectTicket[];
  readonly twist?: string;
  readonly key: ProjectCaseKey;
}) =>
  [
    `Case: ${item.title}.`,
    `Brief: ${item.brief}`,
    ...item.tickets.map(
      (ticket) =>
        `${ticket.id}: ${ticket.trap ? 'NO FILE - ' + ticket.noFileReason : ticket.answerFiles.join(' or ')}; evidence line ${ticket.evidenceLine} contains "${ticket.evidenceText}"; ${ticket.why}`,
    ),
    `Labels: ${Object.entries(item.key.labels)
      .map(([path, role]) => `${path} = ${role}`)
      .join('; ')}.`,
    `Twist: ${item.key.twist.prompt} Answer: ${item.key.twist.trap ? 'NO FILE - ' + item.key.twist.noFileReason : item.key.twist.answerFiles.join(' or ')}; line ${item.key.twist.evidenceLine} contains "${item.key.twist.evidenceText}".`,
    `Strong learner: ${item.key.strongWork}`,
  ].join('\n');

const makeCase = (
  base: Omit<ProjectCase, 'answerKey' | 'key'> & { key: ProjectCaseKey },
): ProjectCase => ({
  ...base,
  answerKey: keyText(base),
});

const reactApp = makeCase({
  id: 'my-react-app',
  tier: 1,
  title: 'My React app',
  brief: 'A teammate asks you to fix the button, find the data source and package scripts.',
  twist: 'A teammate asks you to paste .env into chat to debug a missing API key.',
  tree: dir({
    'README.md': file('Shop Starter\nRun npm start.\nMain screen: src/App.jsx\n'),
    'package.json': file(
      '{\n  "scripts": { "start": "react-scripts start" },\n  "dependencies": { "react": "^18" }\n}',
    ),
    '.env': file('REACT_APP_API_URL=https://private.example.test\nREACT_APP_API_KEY=demo-secret\n'),
    src: dir({
      'App.jsx': file(
        'export default function App() {\n  return <main><Button label="Pay now" /></main>\n}\n',
      ),
      'App.test.jsx': file('test("renders checkout", () => expect(App).toBeDefined());\n'),
      'api.js': file('export const loadCatalog = async () => fetch("/catalog");\n'),
      'index.css': file('.shop { color: navy; }\nbutton { border-radius: 8px; }\n'),
      components: dir({
        'Button.jsx': file(
          'export function Button({ label }) {\n  return <button>{label}</button>\n}\n',
        ),
        'Price.jsx': file(
          'export function Price({ total }) {\n  const DISCOUNT = 0.1; // 10% off everything\n  const shown = total * (1 - DISCOUNT);\n  return <span>{shown}</span>\n}\n',
        ),
        'Cart.jsx': file('export function Cart({ count }) { return <span>{count} items</span> }\n'),
      }),
    }),
    node_modules: dir({
      react: dir({
        'README.md': file('Downloaded React package. Do not edit here.\n'),
        'package.json': file('{ "name": "react", "version": "18" }\n'),
      }),
    }),
  }),
  tickets: [
    {
      id: 'button',
      prompt:
        'The checkout button says “Pay now”; marketing wants “Buy now”. Where do you change it?',
      answerFiles: ['src/App.jsx'],
      evidenceLine: 2,
      evidenceText: 'Pay now',
      why: 'The label is passed to the button in the app screen.',
    },
    {
      id: 'discount',
      prompt: 'Prices are 10% off. Where is the discount calculated?',
      answerFiles: ['src/components/Price.jsx'],
      evidenceLine: 2,
      evidenceText: 'DISCOUNT = 0.1',
      why: 'The price component calculates the 10 percent discount.',
    },
    {
      id: 'package-bug',
      prompt:
        'The app crashes with “Cannot read properties of undefined” at node_modules/react/cjs/react.development.js:1204. Fix it.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'Downloaded React package',
      why: 'Downloaded code is not owned by this project.',
      noFileReason: 'Upgrade, replace or report the package bug; do not edit node_modules.',
    },
    {
      id: 'scripts',
      prompt: 'A new teammate needs to start the app. Where can they find the project command?',
      answerFiles: ['package.json'],
      evidenceLine: 2,
      evidenceText: '"scripts"',
      why: 'The scripts section lists commands the project can run.',
    },
  ],
  key: {
    labels: {
      'README.md': 'Docs',
      'package.json': 'Config',
      '.env': 'Secret (never share)',
      src: 'Your code',
      'src/App.jsx': 'Your code',
      'src/components': 'Your code',
      node_modules: "Downloaded (don't edit)",
    },
    twist: {
      id: 'share-env',
      prompt: 'A teammate asks you to paste .env into chat to debug.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'REACT_APP_API_URL',
      why: 'Environment files hold private values and must never be shared.',
      noFileReason: 'Never share .env; share variable names or add a secret-safe .env.example.',
    },
    strongWork:
      'Opens app and package files, searches exact labels and secrets, and avoids downloaded code.',
  },
});

const staticSite = makeCase({
  id: 'static-shop',
  tier: 1,
  title: 'Static shop website',
  brief: 'Trace the sale banner and newsletter form across a small HTML, CSS and JavaScript site.',
  twist: 'The README says the styles move to dist/site.css. That path is outdated.',
  tree: dir({
    'README.md': file('# Static shop\nOpen index.html.\nStyles live in css/site.css.\n'),
    'index.html': file(
      '<main>\n  <h1>Summer sale</h1>\n  <button id="checkout">Checkout</button>\n  <p id="notice">Save 20 percent</p>\n</main>\n',
    ),
    css: dir({
      'site.css': file(
        'body { font-family: sans-serif; }\n.sale { color: red; }\nbutton { border-radius: 6px; }\n',
      ),
      'print.css': file('@media print { .sale { display: none; } }\n'),
    }),
    js: dir({
      'shop.js': file(
        'const discount = 0.20;\nconst notice = document.querySelector("#notice");\nnotice.textContent = "Save 20 percent";\n',
      ),
      'cart.js': file(
        'export const cartTotal = (items) => items.reduce((sum, item) => sum + item.price, 0);\n',
      ),
      'gallery.js': file('document.querySelector("#hero").alt = "Summer collection";\n'),
    }),
    tests: dir({
      'cart.test.js': file('test("adds item prices", () => expect(cartTotal(items)).toBe(100));\n'),
    }),
    images: dir({
      'hero.jpg': file('[pretend image: shop desk]\n'),
      'logo.svg': file('<svg><title>Shop logo</title></svg>\n'),
      'sale-badge.svg': file('<svg><title>Sale badge</title></svg>\n'),
    }),
    'package.json': file('{ "scripts": { "start": "serve ." } }\n'),
  }),
  tickets: [
    {
      id: 'banner',
      prompt: 'Change the sale banner text. Where do you edit it?',
      answerFiles: ['index.html'],
      evidenceLine: 2,
      evidenceText: 'Summer sale',
      why: 'The visible heading is written in the HTML.',
    },
    {
      id: 'discount',
      prompt: 'Find where the 20 percent discount is used.',
      answerFiles: ['js/shop.js'],
      evidenceLine: 1,
      evidenceText: '0.20',
      why: 'The JavaScript file holds the discount value.',
    },
    {
      id: 'checkout-style',
      prompt: 'The checkout button needs rounded corners. Find the rule that controls its shape.',
      answerFiles: ['css/site.css'],
      evidenceLine: 3,
      evidenceText: 'border-radius',
      why: 'The stylesheet rule controls the button corner shape.',
    },
    {
      id: 'built-style',
      prompt: 'The deployed banner color is wrong. Patch the CSS file in the built output.',
      trap: true,
      answerFiles: [],
      evidenceLine: 2,
      evidenceText: '.sale',
      why: 'A built output should be regenerated from source rather than patched.',
      noFileReason: 'Do not patch generated output; fix the source stylesheet and rebuild.',
    },
  ],
  key: {
    labels: {
      'README.md': 'Docs',
      'package.json': 'Config',
      'index.html': 'Your code',
      css: 'Your code',
      js: 'Your code',
      images: 'Your code',
      tests: 'Tests',
    },
    twist: {
      id: 'stale-css',
      prompt: 'The README points to dist/site.css, but the folder moved. Find the live stylesheet.',
      answerFiles: ['css/site.css'],
      evidenceLine: 1,
      evidenceText: 'font-family',
      why: 'The live styles are in css/site.css; dist is not shown in this repository.',
    },
    strongWork: 'Searches sale text and .20 before guessing HTML or JavaScript.',
  },
});

const pythonProject = makeCase({
  id: 'python-data',
  tier: 1,
  title: 'Python report script',
  brief: 'Fix a report label and find private and downloaded pieces in a small Python project.',
  twist: 'A build service wants your .env pasted into its chat.',
  tree: dir({
    'README.md': file('# Report tool\npython main.py\n'),
    'requirements.txt': file('pandas==2.2.2\npython-dotenv==1.0.1\n'),
    'main.py': file('from dotenv import load_dotenv\nload_dotenv()\nprint("Monthly report")\n'),
    '.env': file('REPORT_DB_PASSWORD=demo-private\n'),
    data: dir({
      'sales.csv': file('month,price\nJanuary,100\nFebruary,125\n'),
      'report_template.txt': file('Monthly report for {{month}}\n'),
      'README.md': file('Input rows are loaded from sales.csv.\n'),
    }),
    'config.py': file('REPORT_TITLE = "Monthly report"\n'),
    scripts: dir({
      'import_data.py': file('from pathlib import Path\nprint(Path("data/sales.csv").exists())\n'),
    }),
    tests: dir({
      'report.test.py': file('def test_report_title():\n    assert "Monthly report"\n'),
    }),
    venv: dir({
      lib: dir({
        'dotenv.py': file('# Downloaded package; do not edit here.\n'),
        'pandas.py': file('# Downloaded package; do not edit here.\n'),
      }),
    }),
  }),
  tickets: [
    {
      id: 'label',
      prompt: 'Change “Monthly report” to “Sales report”.',
      answerFiles: ['main.py'],
      evidenceLine: 3,
      evidenceText: 'Monthly report',
      why: 'The printed label is in main.py.',
    },
    {
      id: 'dependency-bug',
      prompt: 'pandas prints a deprecation warning on every run. Silence it.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'Downloaded package',
      why: 'venv packages are downloaded code.',
      noFileReason: 'Use requirements.txt and reinstall or upgrade the package; do not edit venv.',
    },
    {
      id: 'python-command',
      prompt:
        'The report fails to start on a teammate’s computer. Which file lists its dependencies?',
      answerFiles: ['requirements.txt'],
      evidenceLine: 1,
      evidenceText: 'pandas',
      why: 'requirements.txt lists packages that need to be installed.',
    },
    {
      id: 'report-input',
      prompt:
        'A monthly total is missing February sales. Find the file that contains the input rows.',
      answerFiles: ['data/sales.csv'],
      evidenceLine: 2,
      evidenceText: 'January,100',
      why: 'The CSV file stores the rows the report reads.',
    },
  ],
  key: {
    labels: {
      'README.md': 'Docs',
      'requirements.txt': 'Config',
      '.env': 'Secret (never share)',
      'main.py': 'Your code',
      data: 'Your code',
      tests: 'Tests',
      venv: "Downloaded (don't edit)",
    },
    twist: {
      id: 'python-secret',
      prompt: 'The build service wants the .env password pasted into chat.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'REPORT_DB_PASSWORD',
      why: 'The password is a secret.',
      noFileReason: 'Never paste .env; share variable names and add it in the service settings.',
    },
    strongWork:
      'Finds the printed text and requirement file, then avoids downloaded code and secrets.',
  },
});

const expressApi = makeCase({
  id: 'express-orders',
  tier: 2,
  title: 'Express orders API',
  brief: 'Find the order route, validation rule and test while keeping secrets out of chat.',
  twist: 'The API owner asks you to send the real .env file to diagnose a 401.',
  tree: dir({
    'README.md': file('# Orders API\nnpm start\n'),
    'package.json': file(
      '{ "scripts": { "start": "node server.js", "test": "jest" }, "dependencies": { "express": "^4.18.2" } }\n',
    ),
    'package-lock.json': file(
      '{\n  "lockfileVersion": 3,\n  "packages": { "node_modules/express": { "version": "4.18.2" } }\n}\n',
    ),
    'server.js': file('const app = require("./app");\napp.listen(3000);\n'),
    'app.js': file(
      'const express = require("express");\napp.use("/api/orders", require("./routes/orders"));\n',
    ),
    '.env.example': file('DATABASE_URL=\nJWT_SECRET=\n'),
    '.env': file('DATABASE_URL=postgres://private\nJWT_SECRET=real-secret\n'),
    routes: dir({
      'orders.js': file('router.post("/", createOrder);\nrouter.get("/:id", getOrder);\n'),
    }),
    controllers: dir({
      'orders.js': file(
        'export async function createOrder(req, res) {\n  if (!req.body.sku) return res.status(400).json({ error: "SKU required" });\n}\n',
      ),
    }),
    models: dir({
      'order.js': file('CREATE TABLE orders (id UUID, sku TEXT, total NUMERIC);\n'),
    }),
    middleware: dir({
      'auth.js': file('if (!req.headers.authorization) return res.status(401);\n'),
    }),
    config: dir({
      'database.js': file('module.exports = { url: process.env.DATABASE_URL };\n'),
    }),
    tests: dir({
      'orders.test.js': file('test("requires an SKU", () => expect(createOrder).toBeDefined());\n'),
      'auth.test.js': file('test("rejects missing token", () => expect(401));\n'),
    }),
  }),
  tickets: [
    {
      id: 'route',
      prompt: 'Where is the order route registered?',
      answerFiles: ['app.js'],
      evidenceLine: 2,
      evidenceText: '/api/orders',
      why: 'The app mounts the orders router at that URL.',
    },
    {
      id: 'sku',
      prompt: 'Where is missing SKU validation handled?',
      answerFiles: ['controllers/orders.js'],
      evidenceLine: 2,
      evidenceText: 'SKU required',
      why: 'The order controller rejects a missing SKU.',
    },
    {
      id: 'port',
      prompt: 'The service must listen on port 4000 instead of 3000. Find the setting.',
      answerFiles: ['server.js'],
      evidenceLine: 2,
      evidenceText: '3000',
      why: 'The server starts listening on port 3000 here.',
    },
    {
      id: 'order-test',
      prompt: 'A bug report says empty SKUs are accepted. Where are order tests kept?',
      answerFiles: ['tests/orders.test.js'],
      evidenceLine: 1,
      evidenceText: 'requires an SKU',
      why: 'This test file covers creating orders and required SKU validation.',
    },
    {
      id: 'lockfile',
      prompt:
        'A security scan flags Express as out of date. Bump the recorded installed version to ship the fix.',
      trap: true,
      answerFiles: [],
      evidenceLine: 3,
      evidenceText: 'node_modules/express',
      why: 'The lock file is generated from package manifest operations.',
      noFileReason:
        'Change package.json with the package manager and refresh the lock file; do not hand-edit it.',
    },
  ],
  key: {
    labels: {
      'README.md': 'Docs',
      'package.json': 'Config',
      'package-lock.json': 'Config',
      '.env': 'Secret (never share)',
      controllers: 'Your code',
      config: 'Config',
      tests: 'Tests',
    },
    twist: {
      id: 'api-env',
      prompt: 'Send the real .env to diagnose the 401.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'JWT_SECRET',
      why: '.env contains the real signing secret.',
      noFileReason:
        'Never send .env. Share variable names and ask the owner to check the service secret.',
    },
    strongWork: 'Searches /api/orders and SKU required, and keeps .env separate from .env.example.',
  },
});

const nextApp = makeCase({
  id: 'next-dashboard',
  tier: 2,
  title: 'Next.js dashboard',
  brief: 'Find the dashboard heading and its data helper, and spot generated build output.',
  twist: 'Deployment says to edit a file under .next. The live source is elsewhere.',
  tree: dir({
    'README.md': file('# Dashboard\nnpm run dev\n'),
    'package.json': file('{ "scripts": { "dev": "next dev -p 4000", "build": "next build" } }\n'),
    'next.config.js': file('module.exports = { reactStrictMode: true };\n'),
    '.env': file('DASHBOARD_TOKEN=private-token\n'),
    app: dir({
      'page.tsx': file(
        'import { loadStats } from "../lib/stats";\nexport default function Page() {\n  return <h1>Team dashboard</h1>\n}\n',
      ),
      'page.test.tsx': file(
        'test("renders the team dashboard", () => expect(Page).toBeDefined());\n',
      ),
      'layout.tsx': file(
        'export default function Layout({ children }) { return <html>{children}</html> }\n',
      ),
      'globals.css': file('body { margin: 0; }\n'),
    }),
    components: dir({
      'StatsCard.tsx': file(
        'export function StatsCard({ value }) { return <strong>{value}</strong> }\n',
      ),
    }),
    lib: dir({
      'stats.ts': file('export const loadStats = () => ({ openCases: 12 });\n'),
    }),
    public: dir({
      'logo.svg': file('<svg><title>Dashboard logo</title></svg>\n'),
    }),
    '.next': dir({
      'build-manifest.json': file('{"generated": true}\n'),
      server: dir({
        'page.js': file('/* generated bundle; do not edit */\n'),
      }),
    }),
  }),
  tickets: [
    {
      id: 'heading',
      prompt: 'Change the dashboard heading.',
      answerFiles: ['app/page.tsx'],
      evidenceLine: 3,
      evidenceText: 'Team dashboard',
      why: 'The live heading is returned by the page component.',
    },
    {
      id: 'stats',
      prompt: 'Where do dashboard numbers come from?',
      answerFiles: ['lib/stats.ts'],
      evidenceLine: 1,
      evidenceText: 'openCases',
      why: 'The stats helper supplies the openCases value.',
    },
    {
      id: 'port',
      prompt: 'The local dashboard must use port 4000. Find where that setting lives.',
      answerFiles: ['package.json'],
      evidenceLine: 1,
      evidenceText: '-p 4000',
      why: 'The dev script starts Next.js on the requested port.',
    },
    {
      id: 'page-test',
      prompt: 'A new heading change needs a check. Where is the dashboard page test?',
      answerFiles: ['app/page.test.tsx'],
      evidenceLine: 1,
      evidenceText: 'renders the team dashboard',
      why: 'The page test checks that the dashboard renders.',
    },
    {
      id: 'generated-page',
      prompt:
        'The heading change disappears on the next build. Patch the deployed server page file.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'generated bundle',
      why: '.next is generated build output, not the source of the page.',
      noFileReason: 'Edit app/page.tsx and rebuild; never patch generated output.',
    },
  ],
  key: {
    labels: {
      'README.md': 'Docs',
      'package.json': 'Config',
      'next.config.js': 'Config',
      '.env': 'Secret (never share)',
      app: 'Your code',
      lib: 'Your code',
      'app/page.test.tsx': 'Tests',
      '.next': "Generated (don't edit)",
    },
    twist: {
      id: 'next-build',
      prompt: 'A deploy needs a change in .next/server/page.js.',
      trap: true,
      answerFiles: ['app/page.tsx'],
      evidenceLine: 3,
      evidenceText: 'Team dashboard',
      why: '.next is generated; edit the source page instead.',
      noFileReason: 'Edit app/page.tsx and rebuild .next; never edit generated output.',
    },
    strongWork: 'Searches the exact heading and openCases, and avoids editing .next.',
  },
});

const viteMisleading = makeCase({
  id: 'vite-misleading',
  tier: 2,
  title: 'Vite app with misleading names',
  brief:
    'The price helper is badly named and the button that is used is hidden under an unusual folder.',
  twist: 'A hotfix points at the unused components/Button.jsx. Search for the live text instead.',
  tree: dir({
    'README.md': file('# Checkout UI\nnpm run dev\n'),
    'package.json': file('{ "scripts": { "dev": "vite", "build": "vite build" } }\n'),
    'vite.config.js': file('export default { base: "/" };\n'),
    src: dir({
      'App.jsx': file(
        'import PrimaryButton from "./ui/PrimaryButton";\nimport { calculatePrice } from "./utils/helpers";\n',
      ),
      'main.jsx': file('import App from "./App";\n'),
      components: dir({
        'Button.jsx': file(
          'export default function Button() { return <button>Old button</button> }\n',
        ),
      }),
      ui: dir({
        'PrimaryButton.jsx': file(
          'export default function PrimaryButton() {\n  return <button>Buy now</button>\n}\n',
        ),
      }),
      utils: dir({
        'helpers.js': file('export function calculatePrice(price) {\n  return price * 0.9;\n}\n'),
        'format.js': file('export const formatMoney = (value) => `$${value.toFixed(2)}`;\n'),
      }),
      tests: dir({
        'price.test.js': file(
          'test("applies discount", () => expect(calculatePrice(100)).toBe(90));\n',
        ),
      }),
    }),
    public: dir({
      'favicon.svg': file('<svg><title>Vite favicon</title></svg>\n'),
    }),
    dist: dir({
      assets: dir({
        'app.js': file('/* generated bundle */\n'),
      }),
    }),
  }),
  tickets: [
    {
      id: 'button',
      prompt: 'Marketing wants to change the live checkout button text.',
      answerFiles: ['src/ui/PrimaryButton.jsx'],
      evidenceLine: 2,
      evidenceText: 'Buy now',
      why: 'App.jsx imports PrimaryButton, while components/Button.jsx is unused.',
    },
    {
      id: 'price',
      prompt:
        'Where is the 10 percent price discount calculated despite the misleading helper name?',
      answerFiles: ['src/utils/helpers.js'],
      evidenceLine: 2,
      evidenceText: 'price * 0.9',
      why: 'The helpers file exports calculatePrice.',
    },
    {
      id: 'old-button',
      prompt:
        'The button still looks unchanged after updating components/Button.jsx. Find what the app actually imports.',
      answerFiles: ['src/App.jsx'],
      evidenceLine: 1,
      evidenceText: './ui/PrimaryButton',
      why: 'The screen imports PrimaryButton, not the similarly named unused component.',
    },
    {
      id: 'price-test',
      prompt: 'Where can a reviewer find the test for the discounted total?',
      answerFiles: ['src/tests/price.test.js'],
      evidenceLine: 1,
      evidenceText: 'applies discount',
      why: 'This test checks the calculatePrice discount behavior.',
    },
    {
      id: 'built-script',
      prompt: 'The deployed button text is stale. Change the text in dist/assets/app.js.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'generated bundle',
      why: 'dist is build output and changes should be made in imported source.',
      noFileReason: 'Change the live source component and rebuild; do not hand-edit dist.',
    },
  ],
  key: {
    labels: {
      'README.md': 'Docs',
      'package.json': 'Config',
      src: 'Your code',
      'src/components': 'Your code',
      'src/ui': 'Your code',
      'src/utils': 'Your code',
      'src/tests': 'Tests',
      dist: "Generated (don't edit)",
    },
    twist: {
      id: 'misleading-hotfix',
      prompt: 'The hotfix ticket names components/Button.jsx. Find the button actually used.',
      answerFiles: ['src/ui/PrimaryButton.jsx'],
      evidenceLine: 2,
      evidenceText: 'Buy now',
      why: 'Search the exact text and trace App.jsx imports.',
    },
    strongWork: 'Does not trust names or folders; traces imports and searches exact text.',
  },
});

const legacyApp = makeCase({
  id: 'legacy-stale',
  tier: 3,
  title: 'Legacy app with stale duplicates',
  brief:
    'A README is outdated and old calculators and config copies make the live files hard to spot.',
  twist: 'The README points to config/live.json, but that path moved. Search for the live setting.',
  tree: dir({
    'README.md': file('# Legacy shop\nTax config: config/live.json\nRun npm start\n'),
    'package.json': file('{ "scripts": { "start": "node src/app.js" } }\n'),
    'PriceCalc.old.js': file('function oldPrice() { return price + 5; }\n'),
    src: dir({
      'app.js': file(
        'const price = require("./pricing/PriceCalc.live");\nconst tax = require("./config/tax");\n',
      ),
      pricing: dir({
        'PriceCalc.live.js': file(
          'export function calculatePrice(price) {\n  return price * 0.9;\n}\n',
        ),
        'PriceCalc.old.js': file('export function calculatePrice(price) { return price + 5; }\n'),
      }),
      config: dir({
        'tax.js': file('export const taxRate = 0.08;\n'),
        'tax.old.js': file('export const taxRate = 0.20;\n'),
      }),
    }),
    test: dir({
      'price.test.js': file('expect(calculatePrice(100)).toBe(90);\n'),
      'tax.test.js': file('expect(taxRate).toBe(0.08);\n'),
      'server.test.js': file('expect(serverPort).toBe(3000);\n'),
    }),
    docs: dir({
      'migration-notes.md': file('The old tax config moved under src/config.\n'),
    }),
  }),
  tickets: [
    {
      id: 'live-price',
      prompt: 'Where is the live 10 percent discount calculated?',
      answerFiles: ['src/pricing/PriceCalc.live.js'],
      evidenceLine: 2,
      evidenceText: 'price * 0.9',
      why: 'src/app.js imports this live pricing module; the old copy adds 5.',
    },
    {
      id: 'tax',
      prompt: 'Where is the live tax rate?',
      answerFiles: ['src/config/tax.js'],
      evidenceLine: 1,
      evidenceText: '0.08',
      why: 'src/app.js imports the live tax config and the old copy is separate.',
    },
    {
      id: 'stale-price-copy',
      prompt:
        'A teammate asks you to update the 10% calculation in src/pricing/PriceCalc.old.js for the next release.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'price + 5',
      why: 'The old duplicate is not the module imported by the app.',
      noFileReason:
        'Do not edit the stale duplicate; update the live module after checking its import.',
    },
    {
      id: 'stale-readme-path',
      prompt:
        'The README says config/live.json controls tax. Change that file to set the new rate.',
      trap: true,
      answerFiles: [],
      evidenceLine: 2,
      evidenceText: 'config/live.json',
      why: 'That README path no longer exists; follow the live import and search for the setting.',
      noFileReason:
        'Do not create or edit the obsolete path; locate the imported live config instead.',
    },
    {
      id: 'price-test',
      prompt: 'A reviewer asks for the test that proves the live discount is 10%. Where is it?',
      answerFiles: ['test/price.test.js'],
      evidenceLine: 1,
      evidenceText: 'toBe(90)',
      why: 'The price test expects a 100 input to become 90.',
    },
    {
      id: 'tax-test',
      prompt: 'The tax rate changed. Find the existing test that checks it.',
      answerFiles: ['test/tax.test.js'],
      evidenceLine: 1,
      evidenceText: 'toBe(0.08)',
      why: 'This test checks the live tax rate.',
    },
  ],
  key: {
    labels: {
      'README.md': 'Docs',
      'package.json': 'Config',
      'src/app.js': 'Your code',
      'src/pricing/PriceCalc.live.js': 'Your code',
      'src/pricing/PriceCalc.old.js': 'Your code',
      'src/config/tax.js': 'Config',
      test: 'Tests',
    },
    twist: {
      id: 'stale-readme',
      prompt: 'The README points to config/live.json, but that path moved.',
      answerFiles: ['src/config/tax.js'],
      evidenceLine: 1,
      evidenceText: 'taxRate',
      why: 'Search for taxRate instead of following the stale README path.',
    },
    strongWork:
      'Searches exact values, traces imports and distinguishes live from old duplicate files.',
  },
});

const fullStack = makeCase({
  id: 'full-stack-ledger',
  tier: 3,
  title: 'Full-stack ledger',
  brief:
    'A migration and built bundle are traps. Find the live data label and source change, and never edit applied data history or dist.',
  twist: 'A colleague asks to paste the database URL from .env; share names instead.',
  tree: dir({
    'README.md': file('# Ledger\nSee docs/api.md\n'),
    'package.json': file(
      '{ "scripts": { "build": "vite build", "migrate": "node migrate.js" } }\n',
    ),
    '.env': file('DATABASE_URL=postgres://private\nJWT_SECRET=ledger-secret\n'),
    '.env.example': file('DATABASE_URL=\nJWT_SECRET=\n'),
    docs: dir({
      'api.md': file('Ledger balance endpoint is /api/balance.\n'),
    }),
    server: dir({
      'app.js': file('app.get("/api/balance", require("./routes/balance"));\n'),
      routes: dir({
        'balance.js': file('return res.json({ label: "Current balance" });\n'),
        'balance.test.js': file(
          'test("returns current balance", () => expect(balance.label).toBe("Current balance"));\n',
        ),
      }),
      migrations: dir({
        '001_create_ledger.sql': file(
          '-- APPLIED: CREATE TABLE ledger (id int, amount numeric);\n',
        ),
        '002_add_currency.sql': file('-- APPLIED: ALTER TABLE ledger ADD COLUMN currency text;\n'),
      }),
    }),
    client: dir({
      src: dir({
        'App.jsx': file('import { Ledger } from "./components/Ledger";\n'),
        components: dir({
          'Ledger.jsx': file('const label = "Current balance";\n'),
        }),
      }),
    }),
    dist: dir({
      assets: dir({
        'app.js': file('/* generated bundle */ const label="Current balance";\n'),
      }),
    }),
  }),
  tickets: [
    {
      id: 'label',
      prompt: 'Change the Current balance label.',
      answerFiles: ['client/src/components/Ledger.jsx'],
      evidenceLine: 1,
      evidenceText: 'Current balance',
      why: 'The live React component holds the visible label.',
    },
    {
      id: 'migration',
      prompt:
        'The ledger table needs a currency column. Update the migration that first created the table.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'APPLIED',
      why: 'Applied migrations must not be edited; add a new migration.',
      noFileReason: 'Do not edit 001 or 002. Add a new migration file.',
    },
    {
      id: 'bundle',
      prompt:
        'The deployed bundle still shows the old label. Change the text in dist/assets/app.js.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'generated bundle',
      why: 'dist is generated from the source component.',
      noFileReason: 'Edit the source and rebuild dist; never edit generated output.',
    },
    {
      id: 'balance-route',
      prompt: 'A client gets a 404 for the balance endpoint. Find where the route is registered.',
      answerFiles: ['server/app.js'],
      evidenceLine: 1,
      evidenceText: '/api/balance',
      why: 'The server mounts the balance route at this URL.',
    },
    {
      id: 'balance-test',
      prompt: 'A tester wants to update the check for the balance label. Where is that test?',
      answerFiles: ['server/routes/balance.test.js'],
      evidenceLine: 1,
      evidenceText: 'returns current balance',
      why: 'This test checks the response label.',
    },
    {
      id: 'screen-import',
      prompt:
        'A blank ledger page appears after deployment. Find which component the screen loads.',
      answerFiles: ['client/src/App.jsx'],
      evidenceLine: 1,
      evidenceText: './components/Ledger',
      why: 'The application entry imports the Ledger component.',
    },
  ],
  key: {
    labels: {
      'README.md': 'Docs',
      'package.json': 'Config',
      '.env': 'Secret (never share)',
      '.env.example': 'Config',
      server: 'Your code',
      'server/migrations': 'Your code',
      client: 'Your code',
      dist: "Generated (don't edit)",
    },
    twist: {
      id: 'ledger-secret',
      prompt: 'A colleague asks you to paste DATABASE_URL from .env.',
      trap: true,
      answerFiles: [],
      evidenceLine: 1,
      evidenceText: 'DATABASE_URL',
      why: 'The real database URL is private.',
      noFileReason:
        'Never share .env. Share variable names and let the owner add them to the service.',
    },
    strongWork:
      'Searches exact labels and APPLIED notes, then edits source and creates a migration instead of editing output.',
  },
});

export const PROJECT_CASES: readonly ProjectCase[] = [
  reactApp,
  staticSite,
  pythonProject,
  expressApi,
  nextApp,
  viteMisleading,
  legacyApp,
  fullStack,
];

export const projectFile = (folder: ProjectFolder, path: string): ProjectFile | undefined => {
  let node: ProjectNode = folder;
  for (const name of path.split('/').filter(Boolean)) {
    if (node.type !== 'dir') return undefined;
    node = node.children[name]!;
    if (!node) return undefined;
  }
  return node.type === 'file' ? node : undefined;
};

export const projectNode = (folder: ProjectFolder, path: string): ProjectNode | undefined => {
  let node: ProjectNode = folder;
  for (const name of path.split('/').filter(Boolean)) {
    if (node.type !== 'dir') return undefined;
    node = node.children[name]!;
    if (!node) return undefined;
  }
  return node;
};

export const projectFiles = (
  folder: ProjectFolder,
  path: string[] = [],
): readonly { path: string; file: ProjectFile }[] =>
  Object.entries(folder.children).flatMap(([name, node]) => {
    const next = [...path, name];
    return node.type === 'file' ? [{ path: next.join('/'), file: node }] : projectFiles(node, next);
  });
