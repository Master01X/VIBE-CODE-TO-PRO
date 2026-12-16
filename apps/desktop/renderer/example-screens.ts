export type ExampleScreenId = 'website' | 'app' | 'phone';

export interface ExampleScreen {
  readonly id: ExampleScreenId;
  readonly title: string;
  /** Ids from the Resources library, in reading order. The numbers on the screen follow it. */
  readonly parts: readonly [string, ...string[]];
  /** The whole screen described with the names on it. */
  readonly request: string;
}

export const EXAMPLE_SCREENS: readonly [ExampleScreen, ...ExampleScreen[]] = [
  {
    id: 'website',
    title: 'Website',
    parts: [
      'navbar',
      'primary-button',
      'hero',
      'eyebrow',
      'heading-levels',
      'secondary-button',
      'logo-strip',
      'feature-grid',
      'card',
      'testimonials',
      'avatar',
      'pricing-table',
      'badge',
      'faq',
      'accordion',
      'cta-section',
      'site-footer',
    ],
    request:
      'Build a landing page for [a plant care app]. Start with a navigation bar that has the logo, three links and a primary button. Below it, a two-column hero section: eyebrow text, heading, subheading, a primary and a secondary button on the left, and a picture on the right. Then a logo strip, a feature grid with three cards, one testimonial with an avatar, and a pricing section with three plans and a “Most popular” badge on the middle one. End with an FAQ section as an accordion, a call-to-action section and a footer. On phones, stack everything in one column.',
  },
  {
    id: 'app',
    title: 'App on a computer',
    parts: [
      'sidebar',
      'icon-home',
      'selected-state',
      'search-bar',
      'icon-bell',
      'avatar',
      'breadcrumb',
      'primary-button',
      'stats-row',
      'tabs',
      'select',
      'data-table',
      'checkbox',
      'badge',
      'icon-kebab',
      'dropdown-menu',
      'pagination',
      'toast',
    ],
    request:
      'Build an [invoices] page for a web app. Put the navigation in a left sidebar with icons, and show the selected state on [Invoices]. At the top, a search bar, a bell icon and the person’s avatar. Below, a breadcrumb, the page title and a primary button “[New invoice]” on the right. Then a stats row with three cards, tabs for [All, Drafts, Archived] and a select for the period. The main part is a table with a checkbox, number, customer, amount and a coloured status badge in each row. A kebab icon at the end of the row opens a dropdown menu with [Send again, Duplicate, Delete]. Add pagination under the table, and show a toast at the bottom right after an invoice is sent.',
  },
  {
    id: 'phone',
    title: 'App on a phone',
    parts: [
      'sticky-header',
      'icon-hamburger',
      'search-bar',
      'carousel',
      'chip',
      'list-row',
      'fab',
      'stepper',
      'text-field',
      'radio',
      'toggle',
      'bottom-sheet',
      'icon-close',
      'range-slider',
      'primary-button',
    ],
    request:
      'Build two phone screens for [a bakery app]. Screen one is the shop: a sticky header with a hamburger icon and the logo, a search bar, a carousel with offers, chips to filter by [Bread, Cakes, Vegan], a list row for each product with picture, name, note and price, and a floating action button with a plus. Screen two is the checkout: a stepper with three steps, a text field for the name, radio buttons for pick up or delivery, and a toggle switch for a text message. Before paying, open a bottom sheet with a close icon, a slider to add a tip and a full-width primary button that shows the total.',
  },
];
