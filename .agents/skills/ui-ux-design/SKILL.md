---
name: ui-ux-design
description: Comprehensive UI/UX design heuristics, psychological laws, Gestalt grouping principles, layout patterns, form usability, and accessibility guidelines distilled from uidesign.tips and lawsofux.com. Use when designing, building, auditing, or refactoring web and mobile interfaces, landing pages, forms, cards, and interactive components.
---

# UI/UX Design Skill (`uidesign.tips` + `lawsofux.com`)

## Overview

This skill combines tactical, high-conversion interface rules from **UI Design Tips** (`uidesign.tips`) with foundational human-computer interaction psychology from **Laws of UX** (`lawsofux.com`). Apply these guidelines whenever generating frontend code, auditing UI screenshots or markup, designing user flows, or building component systems.

## 1. Cognitive Load, Decision-Making & Information Architecture

### 1.1 Hick's Law & Choice Overload

* **Law:** The time it takes to make a decision increases logarithmically with the number and complexity of choices (*Hick's Law*), leading to decision paralysis (*Choice Overload*).
* **Action:**
  * Limit primary navigation items and pricing tiers to $3$–$5$ distinct options.
  * Use **progressive disclosure**: hide advanced settings, secondary filters, and edge-case controls behind expandable drawers, "More options" toggles, or multi-step flows.
  * Categorize long lists and provide smart defaults or recommended picks.

### 1.2 Miller's Law, Working Memory & Chunking

* **Law:** The average person can hold only $7 \pm 2$ items in their *Working Memory* at once (*Miller's Law*). Breaking large information sets into smaller, meaningful units (*Chunking*) makes them significantly easier to scan and retain.
* **Action:**
  * Format structured strings automatically into chunks (e.g., credit cards as `4444 4444 4444 4444`, phone numbers as `(555) 234-5678`).
  * Group related dashboard metrics, form inputs, and feature lists into clusters of $3$–$5$ items separated by whitespace.

### 1.3 Cognitive Load & Occam's Razor

* **Law:** *Cognitive Load* is the total amount of mental effort required to understand and operate an interface. *Occam's Razor* states that among competing designs that solve a problem equally well, the simplest one with the fewest assumptions should be selected.
* **Action:**
  * Audit every screen and remove decorative borders, redundant labels, unnecessary form fields, and competing visual focal points.
  * Reuse familiar UI patterns so users spend mental energy on their task rather than learning custom controls.

### 1.4 Tesler's Law (Conservation of Complexity)

* **Law:** Every system has an inherent amount of irreducible complexity. The only question is who deals with it: the user or the system.
* **Action:** Shift complexity onto the software:
  * Auto-detect city/state from a postal code.
  * Infer credit card type from the first digits instead of asking via a dropdown.
  * Pre-fill smart defaults based on user context, locale, or past behavior.

### 1.5 Selective Attention & Cognitive Bias

* **Law:** Users focus attention strictly on stimuli related to their immediate goal (*Selective Attention*) while ignoring anything that resembles an advertisement or secondary banner. Furthermore, *Cognitive Biases* (like anchoring, social proof, and framing) shape how users evaluate options.
* **Action:**
  * Place contextual actions, help cues, and status feedback directly within the user's active focal area rather than in distant sidebars.
  * Never style critical product notices like promotional banners (which triggers banner blindness).

### 1.6 Pareto Principle ($80/20$ Rule)

* **Law:** Roughly $80\%$ of a product's usage and value comes from $20\%$ of its features.
* **Action:** Dedicate primary screen real estate, prominent shortcuts, and the most polished visual hierarchy to the core $20\%$ workflows. Push infrequent administrative actions into secondary menus.

## 2. Gestalt Principles & Visual Grouping

### 2.1 Law of Proximity & Whitespace Over Dividers

* **Law:** Objects that are close to each other are perceived as a unified group (*Law of Proximity*).
* **Action:**
  * Prefer separating menu groups, cards, and layout sections using generous **whitespace** (`gap`, `padding`, `margin`) rather than visual noise from heavy borders.
  * Ensure the spacing *between* distinct groups is at least $1.5\times$ to $2\times$ larger than the spacing *within* a group (e.g., a label must sit closer to its own input field than to the preceding input field).
  * Only use subtle $1\text{px}$ dividers when separating dense, distinct functional groups.

### 2.2 Law of Common Region

* **Law:** Elements tend to be perceived as grouped if they share an area with a clearly defined boundary.
* **Action:** When whitespace alone is insufficient (such as in dense dashboards or complex settings pages), wrap related elements inside a subtle card container, surface tint, or bordered box.

### 2.3 Law of Similarity

* **Law:** The human eye perceives elements with shared visual characteristics (color, shape, size, shadow) as related or having the same function.
* **Action:**
  * Keep all primary interactive elements visually consistent.
  * Never style non-clickable badges or feature tags identically to interactive buttons or links.

### 2.4 Law of Uniform Connectedness

* **Law:** Elements that are visually connected (via lines, shared wrappers, or arrows) are perceived as more related than unconnected elements.
* **Action:** Use joined input-button groups (e.g., search input attached to its submit button), connected stepper lines in multi-step checkouts, and timeline connectors to communicate sequence and relationship.

### 2.5 Law of Prägnanz (Simplicity)

* **Law:** People perceive and interpret ambiguous or complex shapes in the simplest form possible because it requires the least cognitive effort.
* **Action:** Use clean, recognizable geometric silhouettes for icons and illustrations. Avoid overly intricate skeuomorphic details that blur at small sizes ($16\text{px}$–$24\text{px}$).

### 2.6 Von Restorff Effect (Isolation Effect)

* **Law:** When multiple similar objects are present, the one that differs visually from the rest is most likely to be noticed and remembered.
* **Action:**
  * **Primary CTAs:** Make the primary action button visually distinct from all secondary actions.
  * **Highlighting the Best Pricing Offer:** Combine **multiple visual traits** simultaneously so the recommended tier pops:
    1. Distinct border or background tint
    2. Scale/Size increase (e.g., $\text{scale} = 1.05$)
    3. Elevation (stronger `box-shadow`)
    4. Top badge (e.g., *"Most Popular"*)

## 3. Visual Hierarchy, Layout Flow & Conventions

### 3.1 Jakob's Law & Mental Models

* **Law:** Users spend most of their time on other products and bring compressed expectations (*Mental Models*) of how interfaces work. They prefer your site to work the same way as the sites they already know (*Jakob's Law*).
* **Action:**
  * Follow standard spatial conventions: clickable brand logo at top-left, search in header, shopping cart/account controls at top-right, standard icons for common actions.
  * If introducing a major redesign, align with existing user mental models or provide a familiar bridge rather than reinventing core navigation patterns.

### 3.2 Serial Position Effect (Primacy & Recency)

* **Law:** Users best remember the **first** and **last** items in a series, while middle items are recalled least frequently.
* **Action:** In horizontal navigation bars, mobile bottom tab bars, and feature lists, place your most critical items at the **far left/start** (e.g., Home/Dashboard) and **far right/end** (e.g., Primary CTA, Profile, or Cart).

### 3.3 The Gutenberg Principle (Z-Pattern Layout)

* **Rule:** Users scan interfaces containing loose, non-text-heavy content along a Z-shaped path: from top-left (Primary Optical Area) $\rightarrow$ top-right (Strong Fallow Area) $\rightarrow$ bottom-left (Weak Fallow Area) $\rightarrow$ bottom-right (Terminal Area).
* **Action:** Place your primary Call-to-Action (CTA) at the **Terminal Area** (bottom-right of a card, modal, or dialog container) to align with the natural conclusion of the user's eye flow.

### 3.4 Above-the-Fold Conversion & Scroll Prompts

* **Single Primary CTA:** Always include one clear, unmistakable primary CTA above the fold. Avoid competing primary buttons in the hero section.
* **Prompt Scrolling:** Do not create a false floor at the bottom of the viewport. Show a **glimpse of the next section** (e.g., the top $10\%$ to $15\%$ of client logos, cards, or media peeking above the bottom fold) so visitors immediately know there is more content below.
* **Reduce Friction Around CTAs:** Never leave users guessing what happens after clicking a high-commitment CTA (e.g., *"Reserve"* or *"Start Trial"*). Add reassuring micro-copy directly below or beside the button (e.g., *"No credit card required"*, *"You won't be charged yet"*).

## 4. Typography & Readability

### 4.1 The Perfect Header Hierarchy

To guide attention smoothly from the headline to the supporting description:

1. **Font Weight:** Use a heavy font weight (`700`–`800`) for the primary title.
2. **Consistent Type Scale:** Scale headings using a fixed modular ratio, most commonly $1.25\times$ (Major Third). For example, if the title is $40\text{px}$, the subtitle should be:

   $$
   \text{Subtitle Size} = \frac{40\text{px}}{1.25} = 32\text{px}
   $$

3. **Color Contrast:** Lower the contrast/opacity of the subtitle and description text (e.g., `#4B5563` or $70\%$ opacity on light backgrounds) so it does not compete with the primary heading (`#111827`).
4. **Line Height:** Use tighter line-height for large headings ($1.15$–$1.25$) and relaxed line-height for body copy ($1.5$–$1.65$).
5. **Alignment:** Prefer **left alignment** for multi-line headers and body blocks to maximize scannability for left-to-right (LTR) readers.

### 4.2 Optimal Line Width

* **Rule:** Lines of text that are too wide cause eye fatigue when tracking back to the next line; lines that are too narrow break reading rhythm.
* **Action:** Constrain body paragraphs and descriptions to $45\text{ch}$–$70\text{ch}$ (approximately $500\text{px}$–$700\text{px}$ on desktop).

## 5. Cards, Borders, Targets & Ergonomics

### 5.1 Fitts's Law (Target Size & Distance)

* **Law:** The time required to acquire a target is a function of the distance to and size of the target.
* **Action:**
  * Make interactive touch targets at least $44\text{px} \times 44\text{px}$ ($48\text{px} \times 48\text{px}$ recommended on mobile) with adequate hit-area padding.
  * Make full-width buttons on mobile and place primary actions within easy thumb reach at the bottom of the screen.
  * Ensure the entire row/label of a menu item, checkbox, or radio button is clickable—not just the tiny box or text.
  * Display keyboard shortcut hints directly inside or right-aligned within menu items and action buttons so power users can learn them in context.

### 5.2 Nested Border Radius Formula

* **Rule:** Placing a rounded image or inner container inside a rounded card looks visually awkward when both elements use the same border radius or mismatched proportions.
* **Action:** Use the proportional rule of thumb:

  $$
  \text{Outer Radius} = 2 \times \text{Inner Radius}
  $$

  *(Or precisely:* $\text{Outer Radius} = \text{Inner Radius} + \text{Padding}$*).*
  * *Example:* If an inner image has `border-radius: 8px` and the card has `padding: 8px`, set the outer card to `border-radius: 16px`.

### 5.3 Optical Padding on Pill & Rounded Cards

* **Rule:** When a card or badge has highly rounded corners (or pill shape) and contains a circular element on one side (like an avatar) and flat text or an icon on the other, uniform padding looks unbalanced.
* **Action:** Apply **double the horizontal padding** on the non-round edge compared to the edge with the circular element:

  $$
  \text{Padding}_{\text{text edge}} = 2 \times \text{Padding}_{\text{round element edge}}
  $$

### 5.4 Aligning Uneven Elements (Logos, Badges, Icons)

* **Rule:** When arranging items of varying dimensions (such as client logos, payment badges, or feature icons), equal spacing between raw bounding boxes still appears visually chaotic.
* **Action:** Wrap each item in a fixed-size container matching the **width and height of the largest element**, and center each item within its wrapper.

### 5.5 Clickable Affordances & Transparent Avatars

* **Explicit Card Affordances:** Never rely solely on hover states or user intuition to indicate that a card is interactive. Include an explicit, actionable link button or icon cue (e.g., *"Read article* $\rightarrow$*"*) inside the card.
* **Transparent Avatar Fallbacks:** User-uploaded avatars with transparent backgrounds can blend into card covers or backgrounds. Always apply a subtle background fill and a $2\text{px}$–$4\text{px}$ solid border matching the parent surface color around avatars.

## 6. Color, Aesthetics, Icons & Accessibility

### 6.1 Aesthetic-Usability Effect

* **Law:** Users perceive aesthetically pleasing designs as more intuitive and usable, and are more forgiving of minor issues when an interface looks polished.
* **Action:**
  * Invest in consistent spacing, harmonious typography, smooth transitions, and refined elevation so users build immediate trust.
  * **Warning:** During user testing, high visual polish can mask functional usability problems—always verify task completion independently of visual praise.

### 6.2 Purposeful Brand Color Usage

* **Rule:** Overusing your primary brand color across backgrounds, headers, icons, and secondary buttons strips the interface of visual hierarchy.
* **Action:** Reserve the **primary saturated brand color exclusively for primary CTAs and active/selected states**. Build the rest of the interface using neutrals and subtle tints/shades of the primary hue.

### 6.3 Multi-Attribute State Distinction

* **Rule:** Never rely on color alone to communicate status, selection, or validation errors (color-blind users may not perceive the difference).
* **Action:** Combine **at least two visual attributes** (e.g., Color + Icon, Background fill + Font weight, or Border + Checkmark) to distinguish selected items, statuses, or system alerts.

### 6.4 Support Icons with Labels & Responsive Tooltips

* **Icons with Text:** Standalone icons are frequently ambiguous, especially on mobile where hover tooltips do not exist. Pair navigation and toolbar icons with a concise text label.
* **Scannable Menus:** Add a recognizable icon beside each menu item so users can visually identify actions without reading every word, and clearly highlight the active tab/item using background contrast.
* **Responsive Mobile Tooltips:** Hover-activated tooltips fail on touchscreens. Provide a tap-friendly help icon (`?` or `i`) next to the label or button that toggles the tooltip popover on tap/click.

## 7. Forms, Robustness & Input Ergonomics

### 7.1 Postel's Law (Robustness Principle)

* **Law:** *"Be liberal in what you accept, and conservative in what you send."*
* **Action:**
  * Accept flexible human input formats without throwing validation errors: allow spaces, hyphens, or parentheses in phone numbers and credit card fields; trim leading/trailing whitespace in email inputs; handle case-insensitivity gracefully.
  * Format and normalize the input automatically behind the scenes (via input masks or parsers) before sending a strict, standardized payload to the backend.

### 7.2 Parkinson's Law

* **Law:** Any task will inflate until all of the available time is spent.
* **Action:** Streamline form completion so users finish rapidly: leverage browser `autocomplete` attributes, pre-fill known user data, eliminate redundant confirmation fields (such as "Confirm Email"), and keep checkout/signup flows concise.

### 7.3 High-Conversion Form Design (`uidesign.tips`)

1. **Always Keep Labels Visible:** Never replace labels with placeholder text. Disappearing labels force users to rely on working memory to verify their input before submitting.
2. **Single-Column Vertical Flow:** Avoid multi-column grid forms that force a tiring Z-pattern scan. Stack form fields in a single vertical column for rapid top-to-bottom completion.
3. **Label Placement:** Place labels **directly above** input fields. If horizontal space requires left-placed labels on desktop, **right-align** the label text so it sits close to its corresponding input (*Law of Proximity*).
4. **Actionable Placeholders:** Use placeholder text to show an **example format** (e.g., `e.g., jane@company.com` or `+1 (555) 000-0000`), never to repeat the field label.
5. **Minimize Required/Optional Noise:** If $4$ fields are required and $1$ is optional, only mark the single `(Optional)` field. Conversely, if most fields are optional, only mark the required ones.
6. **Choose the Right Input Control:**
   * $\le 3$ **options:** Use visible **Radio Buttons** or segmented controls instead of a dropdown so users see all choices immediately without an extra click.
   * $> 3$ **options:** Use a **Dropdown / Select** menu (with search/filter if $> 10$ options).
   * **Small integers (e.g., cart quantity** $1$**–**$5$**):** Use a **Stepper (`-` / `+` buttons)** instead of a raw text input.
   * **Structured inputs (e.g., phone numbers):** Provide a pre-selected country code selector to prevent format errors.
7. **Group Long Forms:** Break long forms into logical sub-sections (*Chunking*) with clear headings and generous spacing (`gap: 1.5rem`+).
8. **Descriptive Error Messages:** Never say *"Invalid input"*. Explain **why** the error occurred and **how** to fix it (e.g., *"Password must be at least* $8$ *characters and include a number"*).

## 8. Onboarding, Motivation, Performance & Memory

### 8.1 Doherty Threshold ($< 400\text{ms}$) & Flow

* **Law:** Productivity and engagement soar when a computer and its user interact at a pace ($< 400\text{ms}$) that ensures neither has to wait on the other (*Doherty Threshold*), keeping the user immersed in a state of *Flow*.
* **Action:**
  * Provide immediate visual feedback ($< 100\text{ms}$) on every click or tap (button active states, optimistic UI updates).
  * If an operation takes $> 400\text{ms}$, render **skeleton screens**, shimmer placeholders, or determinate progress indicators immediately to reduce perceived wait time.
  * Never interrupt a user's active *Flow* state with unprompted rating popups or non-urgent modal dialogs.

### 8.2 Paradox of the Active User & Empty States

* **Law:** Users never read manuals or long onboarding documentation; they start using the software immediately (*Paradox of the Active User*).
* **Action:**
  * Replace multi-slide introductory carousels with **learning-by-doing**: populate empty states with clickable **starter templates** or sample projects so users experience product value on their first click.
  * Offer brief, contextual inline tips right where the feature is used.

### 8.3 Zeigarnik Effect & Goal-Gradient Effect

* **Law:** People remember uncompleted or interrupted tasks better than completed tasks (*Zeigarnik Effect*), and their motivation to complete a task increases as they get closer to the goal (*Goal-Gradient Effect*).
* **Action:**
  * Use visible **onboarding checklists**, profile completion meters, and multi-step progress bars to create constructive tension toward completion.
  * Apply **endowed progress**: start an onboarding checklist with the first step already checked off (e.g., `[x] Created account — 25% complete`) to accelerate completion via the *Goal-Gradient Effect*.

### 8.4 Peak-End Rule

* **Law:** People judge an experience largely based on how they felt at its **peak** (most intense point, positive or negative) and at its **end**, rather than the average of every moment.
* **Action:**
  * Craft delightful, memorable micro-interactions at the product's core "aha!" moment (the peak) and at task completion (the end—e.g., a reassuring order confirmation or celebratory milestone state).
  * Turn potential negative peaks (like $404$ pages, network failures, or form errors) into helpful, frictionless recovery experiences.

### 8.5 Authentication & Accurate Data Visualization

* **Social Login First:** Place one-click Social Login buttons at the **top** of authentication views to maximize conversion, followed by a clear visual divider (`or continue with email`) and standard email/password inputs for privacy-conscious users.
* **Line vs. Bar Charts:** Do not use smooth line charts when the $x$-axis has discrete, limited categories or aggregated intervals (e.g., total monthly orders), as connecting lines imply continuous intermediate daily values that do not exist. Use a **Bar Chart** for discrete categorical or periodic comparisons.

## 9. Safe Destructive Actions

### 9.1 De-emphasize Dangerous Actions

* **Rule:** Destructive actions (`Delete`, `Remove`, `Cancel Subscription`) must never compete visually with primary positive actions (`Save`, `Keep Plan`).
* **Action:** Style destructive triggers as secondary/ghost buttons or subtle text links in the initial view, separated spatially from the primary CTA (*Fitts's Law*).

### 9.2 Mandatory Validation & Explicit Modal Copy

* **Validate Before Deleting:** Never execute a permanent deletion on a single click. Require an inline confirmation, a confirmation modal, or provide an immediate toast with an **Undo** action.
* **Explicit Verb-Based Button Copy:** Avoid ambiguous modal buttons like *"Yes"* / *"No"* or *"OK"* / *"Cancel"*. Use clear, action-specific copy that states the exact outcome:
  * **Headline:** *"Delete Project 'Apollo'?"*
  * **Body:** *"This action is permanent and will remove all* $14$ *datasets."*
  * **Cancel Button:** *"Keep Project"*
  * **Destructive Button:** *"Yes, Delete Project"*

## 10. Comprehensive UI/UX Audit Checklist

When reviewing or writing UI code, verify against this checklist:

* [ ] **Cognitive Load & Choices:** Are top-level choices limited ($3$–$5$ items per *Hick's Law*), data chunked into digestible groups (*Miller's Law*), and system-inferable steps automated (*Tesler's Law*)?
* [ ] **Gestalt Grouping:** Are related items grouped via whitespace (*Law of Proximity*) or subtle containers (*Law of Common Region*) rather than excessive divider lines?
* [ ] **Conventions & Positioning:** Does the layout respect familiar user mental models (*Jakob's Law*), place key nav items at the start/end (*Serial Position Effect*), and position the primary CTA at the terminal Z-pattern area with scroll prompts?
* [ ] **Typography:** Do headers follow a $1.25\times$ scale, reduced subtitle contrast, left alignment, and a $45\text{ch}$–$70\text{ch}$ body width limit?
* [ ] **Targets, Cards & Radii:** Are touch targets $\ge 44\text{px} \times 44\text{px}$ (*Fitts's Law*), nested radii proportional ($\text{Outer} = 2 \times \text{Inner}$), and pill cards given $2\times$ padding on the text edge?
* [ ] **Color, Contrast & Isolation:** Is the brand color reserved for primary actions (*Von Restorff Effect*), and do active/error states combine color with an icon or shape?
* [ ] **Forms & Robustness:** Are inputs stacked in a single column with permanent top labels, flexible input parsing (*Postel's Law*), and optimal controls (radios for $\le 3$ options, steppers for small counts)?
* [ ] **Performance & Motivation:** Do interactions respond in $< 400\text{ms}$ or show skeletons (*Doherty Threshold*), provide starter templates in empty states (*Paradox of the Active User*), and celebrate completion (*Peak-End Rule*)?
* [ ] **Safety:** Are destructive buttons visually de-emphasized and guarded by confirmation modals with explicit verb labels?

