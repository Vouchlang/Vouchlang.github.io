# Vouchlang: personal portfolio website

A public, one-page portfolio for Vouchlang, an IT lecturer, software developer and student at the University of South-East Asia (USEA), Cambodia.

This README is the brief for the coding agent. Read all of it before changing anything.

## Start here

1. If `index.html` is in this folder, it is the finished first version. **Improve it; do not rebuild it.**
2. If `index.html` is missing, build it from this README.
3. Ask Vouchlang for the items under [Information still needed](#information-still-needed). Do not guess them.
4. Work through the [Tasks](#tasks) in order and show the result after each one.

## Goal

- Show visitors who Vouchlang is, what he or she teaches, and what he or she builds.
- Feel simple, modern and young, without looking childish.
- Work well on phones first, then on laptops.

Vouchlang's pronouns are not given. On the page, write in the first person ("I teach", "I build").

## Technical rules

- Static site: plain HTML, CSS and JavaScript, split by job: markup in `index.html`, styles in `css/`, scripts in `js/`.
- Scripts are ordinary `<script>` files, not modules, so the page still works when opened straight from the folder.
- No database, backend, login, framework or build step.
- No tracking, no cookies, and no visitor data saved or sent. Three exceptions, chosen by Vouchlang (December 2026): the light/dark choice, the English/Khmer choice and the Modern/Minimal choice are saved in the visitor's own browser (`localStorage`, keys `nv-theme`, `nv-lang` and `nv-look`) so they are remembered between visits. They are never sent anywhere.
- The only outside resource is Google Fonts. Keep a fallback font for each.
- Put images in an `images/` folder, compressed, each with alt text.
- The page must open correctly by double-clicking `index.html`.

```text
portfolio/
├── index.html        page content (English text lives here)
├── 404.html          shown by GitHub Pages for any address that does not exist (own small style, follows the saved theme and language)
├── README.md
├── css/
│   ├── style.css     the Modern theme (the orrery): colours, layout, animation
│   └── minimal.css   the Minimal theme (the landscape), loaded instead of style.css
├── js/
│   ├── contact.js    contact links (edit this to add or hide one)
│   ├── i18n.js       Khmer text and the labels used in both languages
│   ├── main.js       behaviour: language switch, demo, scroll effects, screenshots
│   ├── orrery.js     Modern's 3D scene: the stone plinth, glowing rings and drifting stones
│   ├── scene.js      Minimal's 3D scene: the Cambodian landscape and the tuk-tuk
│   ├── effects.js    the menu dock (from ThreeUI)
│   ├── rows.js       Modern without WebGL: the research cards slide sideways in a row
│   ├── tools-orbit.js Modern: tools ride gold rings round a small sun
│   ├── me.js         Modern: Vouchlang as a robot, typing on a stone in the opening
│   ├── shift.js      Modern: light / dark as a ring of fire that opens and closes the light world
│   ├── stones.js     Modern: the 3D asteroids of experience, education, research and contact
│   ├── portals.js    Modern: the robot, the circle of project portals and the project window
│   ├── books.js      Modern: the class books that open on their lessons
│   └── vendor/
│       └── three.min.js   Three.js r149, MIT licence, kept here so nothing loads from a CDN
└── images/
    ├── favicon.svg
    ├── narom-vouchlang.webp   the photo (Minimal)
    ├── me-robot.webp          a picture of the robot in js/me.js, for browsers without 3D
    ├── preview.jpg            the card shown when the link is shared (1200 × 630)
    ├── books/        Modern: the covers of the class books
    ├── projects/     Modern: the app menu and homework steps shown in the portals
    ├── helpdesk/     Helpdesk screenshots
    └── self-eval/    self-evaluation tool screenshots
```

## Page content

Use only the facts below. Never invent degrees, awards, employers, numbers, testimonials or links.

### 1. Hero

- Greeting: សួស្តី
- Title: I'm Vouchlang
- Text: I teach IT at the University of South-East Asia in Cambodia, and I build software for problems I see on campus.
- Buttons: See my projects, Get in touch
- Picture: the 3D scene (see Design). The profile photo is in the About section.

### 2. About

- Works in the Faculty of Science and Technology at USEA
- Teaches web, mobile and office computing
- Also a student in the Information Technology program
- Designs tools that make marking, checking documents and following student progress easier

### 3. Projects

| Project | Status | Technology |
|---|---|---|
| USEA mobile app | Since 2023; on Google Play and the App Store (added December 2026) | Flutter, Dart, GetX |
| IT Helpdesk and Asset Management System | Since June 2026; built, now being improved (confirmed December 2026) | Laravel, MySQL, Figma |
| USEA Verify | August to October 2026, working demo | PHP, MySQL |
| Student self-evaluation tool | November 2026 | Web app |
| Homework auto-check system | December 2026, in planning | Python, MySQL |

**USEA mobile app**
The University of South-East Asia's app for Android and iPhone. Guests browse events, programs, scholarships and the career center without an account; students and guardians sign in for their schedule, attendance, results and payments. Khmer and English. Vouchlang leads its development; two other developers have also contributed. Store links: Google Play `com.edu.usea_app`, App Store id6469110623. Google Play showed 1K+ downloads in December 2026.
- The card shows an illustration of the home screen built from the app's own menu labels, not screenshots. The store screenshots show a real student's photo, name, ID, marks and a phone number, so never copy them.

**IT Helpdesk and Asset Management System**
Manages IT equipment and repair requests in one place.
- 3 user roles: Admin, Staff, Technician
- 16 database tables
- 8 screens designed: Admin Dashboard, Asset List, Asset Detail, Add/Edit Asset, Asset Assignment, Asset History, Reports, Repair Request Management
- Planned before coding: requirements, use cases, data flow diagrams, ERD, interface design, and a testing chapter in Khmer

**USEA Verify**
Puts a QR code on university documents so that people can check they are real. Authorised staff create the records. A wrong document can be revoked and issued again. Always call it a "working demo", because it is not an official university service.

**Student self-evaluation tool**
Students rate themselves one question at a time, then see their total and what it means. Lecturers set the questions, scales and score ranges. Made for another teacher to use with his own students. The page has a small three-question demo that saves nothing.

**Homework auto-check system**
Lecturers create classes and tasks, each with an instruction and a rubric, then import all student files and check them together. It must allow for students writing in their own words, and run without paid AI services. Always show it as "in planning" until Vouchlang says otherwise.

### 4. Teaching

| Course | Details | Topics |
|---|---|---|
| Hybrid App Development | Year 4, Semester 1 | Flutter, Dart, layouts, widgets, state management, publishing |
| Web App Development I | Year 1, Semester 2 (ICTB2007, 3 credits) | HTML, CSS, Tailwind, SEO basics |
| Computer for Administration | Year 1, Semester 1 (FDY1005, 3 credits) | 14 lessons: computers and typing, Windows, Word (3 to 8), Excel (9 to 12), PowerPoint, internet and email |

- Prepares lessons in Khmer
- Prefers active and group learning to lectures alone
- Wrote a Hybrid App Development (Flutter) book in Khmer, and a textbook for Web App Development I
- **On the page, show only the course name, year and semester, and what is inside each book** (asked by Vouchlang, 28 December 2026). Do not say who wrote or worked on the books, and leave out codes, credits and the learning-outcome line.
- Course book for Computer for Administration: "Computer for Administration", 7th edition, October 2025, by Hong Bunleab, published by USEA. Vouchlang did not write it; its credits page names Vouchlang in the spelling-check team and in the design and typing team. The book is copyrighted and sold by the university, and its exercises use people's names, so never add the PDF, its pages, its cover or its exercises to this repository. Only the lesson titles are used.
- Tracks how well classes reach their course learning outcomes

### 5. Research and quality

- Surveys and interviews with IT graduates and employers, on careers and missing skills
- Focus groups with IT lecturers, on teaching, assessment and resources
- Training sessions on internal quality assurance

### 6. Skills

- **Mobile:** Flutter, Dart
- **Web:** HTML, CSS, Tailwind, PHP
- **Data:** MySQL, database design
- **Design and analysis:** Figma, use cases, data flow and ER diagrams
- **Learning now:** Laravel

Do not add skill percentages or star ratings.

### 7. Contact

- Faculty of Science and Technology, University of South-East Asia (USEA), Cambodia
- Contact links are set in `js/contact.js`. Empty ones stay hidden.

## Design

| Use | Light | Dark |
|---|---|---|
| Background | `#ffffff` | `#10122b` |
| Text | `#17182b` | `#f4f3ff` |
| Hero | `#ffc933` marigold | `#1d2468` night blue |
| Teaching section | `#2340e8` cobalt | `#2b43cf` |
| Contact section | `#ff6a4d` coral | `#ff6a4d` |
| Skills section | `#eef0ff` | `#1a1d42` |

- **Fonts:** Unbounded for headings, Onest for body text, **Siemreap for all Khmer text**
- Large flat areas of colour, clear headings and plenty of space
- Body text around 17px, and nothing below 13px
- A road runs down the page margins behind the sections and crosses sides only in the gaps between them. A small car drives along it as the visitor scrolls, and a milestone fills in at each section. It is decoration only, and with reduced motion it shows as a still road.
- Follow the visitor's light or dark setting, with a button in the top bar to switch. The choice is remembered between visits in the visitor's own browser. A `?theme=dark` or `?theme=light` link still works.
- Respect the reduced-motion setting
- Avoid purple gradients, emoji icons, slogans and heavy animation

**Update, December 2026:** Vouchlang prefers a minimal design with some interactive animation, using only two colours: deep teal `#02343F` and cream `#F0EDCC` (light mode: cream background, teal text; dark mode: the reverse). Softer tones are mixes of those two. This replaces the colour table above. Animations must stay subtle and switch off with the reduced-motion setting.

**Update, 28 December 2026 (since 29 December this is the Minimal look):** Vouchlang asked for the concept of ThreeUI's "Kage" landing page (threeui.com): one live 3D scene behind the whole page, with a camera that travels through it as the visitor scrolls. This replaces the "heavy animation" rule and the flat road above.

- The scene is Cambodian, not Japanese: a country road past rice fields and sugar palms to an Angkor-style temple, a tuk-tuk to follow, and a large "សួស្តី" standing in the field. Dark theme is night with a moon and lamps; light theme is day.
- It is all drawn in `js/scene.js` from simple shapes. No model files or pictures. Colours are in `PALETTE`. Camera stops, one per section, are in `STOPS`.
- `js/vendor/three.min.js` (Three.js) is the only library. It is a local file, so the page still opens by double-clicking.
- `#veil` lays the page colour over the scene where there is text, and clears in the gaps between sections. On phones (narrower than 760px) it covers more, because the text spans the whole width. Keep text easy to read in both themes when changing it.
- The "សួស្តី" greeting belongs to the opening only: it fades out as the camera leaves it (with reduced motion it goes once the opening has scrolled half away). On phones it stands in the sky beside the main tower, clear of the palms and the rice.
- Slow devices get fewer pixels, then no idle movement. With reduced motion the scene is one still picture. Without WebGL the earlier flat design shows (palms, road and marquee).
- The menu dock and sliding button labels are adapted from ThreeUI Community (MIT). Keep the licence notice in `js/effects.js`.

**One card style, 29 December 2026:** Vouchlang found Modern had too many different styles and wants one standard look. Every section uses the same card (this was Modern on 29 December and is now the Minimal look; the orrery Modern keeps the same cards in its own colours): cream (`--surface`, dark `#131f33`) with a hairline border, 24px corners (`--r`) and a soft shadow, a small orange line for dates, terms and group names, a title in Unbounded and grey text. It is set once under "Cards: one style for every section" in `css/style.css`. The 3D landscape, the tuk-tuk and the opening stay behind the page.

- Experience, education, classes, research and tools are grids of these cards. Projects are wide cards with the words on the left and the picture on the right. The contact card has the message on the left and the links on the right.
- These were taken out on 29 December 2026, and the scripts for them deleted: the 3D project figures on a turning stage (`js/cast.js`, `js/orbit.js`), the tilting experience cards with drawings, education as temple steps, the class books on a shelf (`js/shelf.js`), the tool globe (`js/orb.js`), the research paper notes and the turning postcard. They are in the git history. Don't bring back a different style for one section; add new things as the same card.
- Do not add figures or results to Research unless Vouchlang gives them.

**Two themes, 28 December 2026:** Vouchlang asked for a second, minimalist theme next to the first one. Both have a light and a dark mode, and the button after "Contact" in the menu switches between them. Visitors see **Modern** first; a `?look=minimal` or `?look=modern` link opens one directly.

- **Modern** (29 December 2026, Vouchlang's choice, after ThreeUI's "Orrery" hero): an orrery behind the page, drawn in `js/orrery.js`. A worn stone plinth of two column drums with boulders round it, three glowing orbit rings with small stones riding them, and loose stones and dust drifting. The camera rises and turns a little as the visitor scrolls. Dark mode is near-black with gold light; light mode is limestone with bronze rings. Vouchlang asked for the foreground to follow the Orrery too, so: the menu is a dark dock of small tiles, each with a thin icon and a short plain label (the active one is cream); the opening has the name in large Instrument Serif over two lines, the same style as "Say hello" at the end, short grey text, links drawn as a ruled line with an arrow, two real facts from the USEA app with small icons, and by the orrery Vouchlang as a 3D robot software engineer (`js/me.js`, linking to About; Vouchlang asked for this in place of the photo card, looking like them and not on a card) beside one cream project card (the Helpdesk, linking to Projects) built like the contact cards: picture, title, one line, arrow at the lower right. A small plain caption sits at the foot. (The name used to stand very large and faint behind the opening and Contact; it was taken out on 30 December 2026.) The robot stands in for the portrait, so About is words only. Every section uses the same cream cards (cream in both themes) with quiet grey date and term lines. Modern-only parts carry the class `orrery-only` or sit in `.hero-pic`, and `css/minimal.css` hides them; the menu icons are `.ni`. To keep every section neat, both looks use the same short gap between sections (about 130 px on a computer, 80 px on a phone; Vouchlang found the old wide gaps too big), one heading size, the opening words on the same left edge as the sections, and Tools as a single card with one row for each kind of tool (the fallback when JavaScript is off).

Several Modern sections have a richer layout of their own (Vouchlang's choice, 29 December 2026); Minimal keeps its cards for all of them:

- **Experience and Education:** 3D asteroids with craters and the year cut in gold, drawn by `js/stones.js`. They float, with small rocks drifting round them. The words under them are ordinary text. The newest is the largest, and gold rings go round "Now". They were upright stones on a foot before; Vouchlang found those looked like gravestones, so never stand them up on a base again. The two groups stay separate because "Before" has no year, so merging them would mean guessing an order. Vouchlang found flat stones with line icons too much like AI work and asked for the rules of Impeccable (impeccable.style): no icon-and-text panels, sun rays, glow outlines or decoration that means nothing. Without WebGL they show as two timelines. The carving (the rock texture and the letters) waits until the page has finished loading and the browser is idle, and the Khmer font is fetched only when the page is in Khmer, so the text and buttons are ready first.
- **Switching:** the language, and light / dark in Minimal, melt from the old page into the new one (`melt()` in `js/main.js`, a View Transition; older browsers change at once). Light / dark in Modern is a portal (`js/shift.js`; Vouchlang wanted it cooler than a fade): the light world opens out of the theme button in a ring of fire with sparks and small rocks, and for dark it is drawn back in like an eclipse; then the orrery's rings turn fast and slow down. Minimal keeps the plain fade. Vouchlang found the earlier switches slow, so keep heavy work out of them: 3D loops stop while `window.nvStill` is true, and long work waits while `window.nvMelt` is true. The gold of the carved letters is one colour in the shader, so light / dark never cuts them again; a new language does, in small steps, and each asteroid turns round once to show it. Modern / Minimal has to load the page again, so it goes out to the next look's page colour and comes in from it (`.lookfade`, `data-arrive`). With reduced motion everything changes at once.
- **Projects:** Vouchlang as a robot, with the same look as the figure in the opening (hair, brows, moustache, ear stud, blue shirt, navy tie, white lanyard; Vouchlang asked for this), stands on a ledge of rock at the lower left (on the ground, not floating; Vouchlang asked for this), looking up at the circle of project portals floating above in space, in a red cloak with gold edges and a high collar round the back of its head (Vouchlang asked for a Doctor Strange-like cloak; it sways, and flares out while the robot casts), and chooses between them (`js/portals.js`). On phones the robot stands below the circle, so neither is crowded, and below 960 px only the front project is named. Whenever the circle turns (arrows, drag, keys or the robot's own tour), the robot casts, as Vouchlang asked (like Doctor Strange opening a portal): one hand held up by the chest with the middle and ring fingers bent, the other tracing quick circles that throw a large ring of sparks; it fades about a second after the circle stops. Vouchlang asked for the idea of Doctor Strange choosing a universe; only that idea is used, and the robot is our own, so add no film or comic characters, names or art. Visitors drag the circle, or use the arrows or arrow keys, and a click opens the project's full card in a window. The pictures in the portals are in `WORLDS`, in the same order as the `.pj` cards. They use only the page's stone, cream and gold (set on `.verse`), not a colour for each project. The USEA app and homework pictures (`images/projects/`) are photographed from our own cards in `index.html`; take them again if those cards change, and use a real screen of the homework checker when it is built. Without WebGL the cards show as a bento grid.
- **Classes:** three books, after ThreeUI's "Bestsellers Book Showcase" (`js/books.js`). A click turns the book aside with its cover ajar and shows its lessons. Show only the name, the year and semester, and the lessons: nothing about who wrote the books, and never the real covers or pages. The covers are our own 3D pictures (`images/books/`, 720 × 1013, listed in `COVERS`): a keyboard with English and Khmer keys, a web page taken apart into its blocks, and one app on two kinds of phone. They replaced drawings made of simple shapes, which looked like AI work. Leave the top 40% empty for the name and term. Lessons are the `.lessons` lists in `index.html`. Web App Development I and Hybrid App Development show topics until Vouchlang gives their tables of contents.
- **Tools:** an orbit (`js/tools-orbit.js`). The tools ride three gold rings around a small sun, like the orrery behind the page, coloured by group, over a soft dark patch so the scene's own rings don't run through the words. The key is a row of buttons: pointing at a group, or reaching it with the Tab key, lights its tools; a click, Enter or Space keeps it lit, and a second press or Escape clears it. On phones (under 620 px) the rings stand taller than wide and turn too (Vouchlang asked for this, with tools on an inner ring like on a computer): five or six short names ride the inner ring (three below about 355 px), the rest the outer ring the other way round, long names on two lines, and a small stone goes round the sun. `share()` and `pace()` keep the names apart at every point from 320 px in both languages; check that again after adding a tool. The real list stays in the page, hidden from view, for screen readers; the rings stand still with reduced motion, nothing is measured until the orbit comes near the screen, and without the script the tools show as one card.
- **Research:** the same asteroids, longer, with each topic cut in and what was done written under it. Without WebGL it is one row of cards that slides sideways (`js/rows.js`).
- **Contact:** the end of the page answers the opening: large serif words on the left, cream cards floating by the orrery on the right, each with a small asteroid, and the name behind. The orrery comes back to full light here (`end` in `js/orrery.js`). Links still come from `js/contact.js`.
- **Minimal** is what Modern was before (Vouchlang asked for this on 29 December 2026): the Cambodian 3D landscape and tuk-tuk (`js/scene.js`) behind the same cream cards, in the saffron and night-blue colours below. Its styles are `css/minimal.css`, which replaces `style.css` completely. The earlier Minimal design (navy tiles, project windows, `js/minimal.js`) was replaced and is in the git history.
- The small script in the head of `index.html` picks the theme before the page is drawn. After adding something new to the page, style it in both files.

**Wording, 29 December 2026:** Vouchlang wants the page to read as if a person wrote it, not AI. Headings are plain ("Things I've built", "What I teach", "Say hello"). No small labels above headings, and no numbers such as 01, 02, 03. Leave out slogans, "Now improving" status lines, code-style tags such as `teach(); build();`, and a "No cookies, no tracking" line. Keep new text short and plain, in both looks. The look follows the same idea: no gradient text, no coloured bar down the side of a card, no rainbow foil or spiral patterns, and no isometric icons. Research is three plain cards.

**Speed and spacing, 29 December 2026:** both looks must be usable quickly (measured 29 December: about 0.8 s on a desktop for each; on a phone slowed four times, Modern 1.2 s and Minimal 0.9 s). Keep it that way:

- The 3D scripts load after the page has drawn its text (head script in `index.html`), and `js/scene.js` and `js/orrery.js` build their scenes in steps with a pause after each. If the first steps are far too slow for this computer, they give up and the flat design shows (`tooSlow`).
- Do not read sizes such as `scrollHeight` while the page is starting up; wait for the next frame. The flat road works out its own length instead of asking the browser.
- A menu link lands just above the section's heading: `scroll-margin-top` on `.sec` takes back the empty space above it (`--pad`). The space between sections stays. "Say hello" is the end of the page, so it cannot scroll higher.
- Testing tip: on an Apple chip Mac, check that Node is the arm64 build (`node -p process.arch`). An Intel build of Node makes Playwright start Chrome through Rosetta, where 3D is up to 100 times slower and the results are not what visitors see.

**Web guideline fixes, 30 December 2026:** the page was checked against Vercel's Web Interface Guidelines. Keep these when changing it:

- **Links to one item:** each project and class has its own address, which appears in the address bar when it is opened: `#usea-app`, `#helpdesk`, `#self-evaluation`, `#homework-check`, `#computer-for-administration`, `#web-app-development`, `#hybrid-app-development`. In Modern the link opens the project window or the book; in Minimal it goes to the card. They are the `id`s in `index.html`, so do not rename them once links have been shared.
- **Pause button:** the Helpdesk pictures have one in both looks (not shown with reduced motion, where nothing moves). The tool rings had one too; Vouchlang asked to take it out on 30 December 2026, so do not add it back. The rings still stand still with reduced motion.
- The Copy button says what happened, on the button and to screen readers (`#said`). If the browser refuses, it selects the address instead.
- The opening is inside `<main>`; the sections below it are in `.sects`, which holds the road.
- Names of people, tools and stores carry `translate="no"`. Pictures below the opening load when they are near.

**Colours, 28 December 2026 (now the Minimal look):** the two-colour teal and cream palette did not suit the 3D scene, so Vouchlang asked for better colours. This replaces both colour rules above.

| Use | Light (sunrise) | Dark (moonlit night) |
|---|---|---|
| Background | `#fdf1e2` | `#0b1424` |
| Cards | `#fffaf3` | `#131f33` |
| Text | `#1b2440` | `#f8eedc` |
| Highlight (buttons, markers) | `#b5400f` saffron | `#f7b545` lamplight |
| Picture panels | `#1b2440` | `#22345a` |

Page colours are at the top of `css/minimal.css`; scene colours (sandstone, rice, red-earth road, moon) are `PALETTE` in `js/scene.js`. Change the two together.

**Modern colours, 29 December 2026 (the orrery):**

| Use | Light (limestone) | Dark (night) |
|---|---|---|
| Background | `#e9e3d8` | `#0d0c0a` |
| Cards (cream in both) | `#faf7f1` | `#faf7f1` |
| Text | `#1c1915` | `#efe6d6` |
| Highlight (buttons, markers) | `#8a5a1c` bronze | `#e9b765` gold |
| Menu dock | `#16140f` | `#16140f` |

Page colours are at the top of `css/style.css`; scene colours (stone, ring gold, lamp, dust) are `PALETTE` in `js/orrery.js`. Change the two together.

## Information still needed

Ask Vouchlang for these. Until they are given, leave them off the page. Do not show empty placeholders.

- [x] Full name, in English and Khmer: Narom Vouchlang, ណារុំ វួចឡាង
- [x] Public contact links: email, Telegram and GitHub are in. Facebook is skipped for now (Vouchlang's choice). No LinkedIn.
- [x] Portrait: Modern shows the robot of `js/me.js` instead of a photo (Vouchlang's choice, 29 December 2026). Minimal keeps `images/narom-vouchlang.webp`, the real photo, retouched on this Mac (29 December 2026; nothing was uploaded): acne spots lifted from the colour layer only, so the skin keeps its own grain; a touch warmer and brighter; eyes and brows lightly sharpened; on a plain warm grey studio background with a soft shadow. Nothing else about the face is changed. Vouchlang found a coloured pencil sketch, a gold-lit version with a ring, a plain coloured background with a sun disc, and a flat vector cartoon unappealing, so keep it a clean, natural photo. Keep the original `my_pf.jpg` out of the public repository.
- [x] Degrees and past work experience: education (high school 2018; Bachelor of Science in IT 2022 at USEA; Master of Science in IT at USEA now). Work: now Head of Mobile App Development and Lecturer at USEA; before, Graphic Designer at Cafe 101 (no dates given)
- [ ] Project screenshots that are safe to show: Helpdesk done (`images/helpdesk/`: login, dashboard, assets, repairs). They were taken from a throwaway copy filled with the project's sample data, with every person renamed to "Staff Member 1", "Technician 1" and so on. Self-evaluation done (`images/self-eval/`: questions, result, lecturer setup). The tool lives as a Claude artifact, not in Documents/USEA_Teaching; the pictures were taken from a local copy with sample answers. Its test entries were removed on 26 December 2026; it now has 5 questions, with totals from 5 to 25. The homework checker is still in planning.
- [x] Permission from USEA to show USEA Verify publicly: not given; it is still in testing, so it is off the page
- [x] Correct course name: "Computer for Administration" (corrected by Vouchlang, 28 December 2026)
- In Khmer, Vouchlang is called គ្រូបង្រៀន, not សាស្ត្រាចារ្យ
- [x] Vouchlang checked the Khmer text (the `KM` object in `js/i18n.js`) and approved it on 26 December 2026, and the lines added for the projects and teaching sections on 28 December 2026.

## Privacy

This site is public, and so is everything in its repository. Never add:

- Student names, marks, classes or submitted work
- Exam or quiz questions and answers
- Passwords, keys, database names, server addresses or file paths
- Screenshots containing real people's data
- Phone numbers or home addresses, unless Vouchlang asks for them to be public

## Tasks

1. Open the page and check it at 360px, 768px and 1280px wide, in light and dark mode.
2. Add the contact details and full name.
3. Add the profile photo, education and experience, if given.
4. Replace project illustrations with real screenshots, if given. Then remove or update the line "The pictures below are illustrations, not screenshots."
5. If Vouchlang wants it, add a Khmer version with an English/Khmer switch. Have Vouchlang check the Khmer before it goes live.
6. Put the site online.

## Link preview

When the link is shared (Telegram, Facebook, LinkedIn, X) it shows `images/preview.jpg`, a 1200 × 630 picture of Modern's opening in dark mode, with the page title and description (the `og:` and `twitter:` tags in `index.html`). After changing the opening a lot, take the picture again. Telegram and Facebook keep old previews for a while.

## Putting it online with GitHub Pages

**Live since 26 December 2026:** https://vouchlang.github.io/ (repository `Vouchlang/Vouchlang.github.io`, Pages from `main`, `/ (root)`). To update the site, commit and push to `main`; GitHub rebuilds it in about a minute.

Ask Vouchlang before making anything public.

1. Create a public GitHub repository and add `index.html` at the top level, with the `css/`, `js/` and `images/` folders beside it.
2. In the repository, open **Settings**, then **Pages**.
3. Choose **Deploy from a branch**, then the `main` branch and the `/ (root)` folder.
4. Save, wait a few minutes, then open the address GitHub shows.

If this README should not be public, leave it out of the repository.

## Finished when

- [ ] Every fact on the page matches this README or came from Vouchlang
- [ ] No sideways scrolling at 360px wide
- [ ] All links and buttons work, including by keyboard
- [ ] Khmer text displays correctly in Siemreap
- [ ] No errors in the browser console
- [ ] Nothing from the Privacy list is on the page or in the repository
- [ ] Vouchlang has approved the final version

## Screen sizes

Checked from 320 px phones to 1920 px screens in both looks and both languages (29 December 2026): nothing scrolls sideways. The contact card puts its words above the links below 1000 px, the Copy button moves under the email on phones, and the link icons drop out at 380 px and below, so the email and GitHub address always stay on one line. Three cards on two columns let the third take the full width. On narrow phones the phone illustration, the self-evaluation demo and Modern's opening cards get smaller type and padding instead of overflowing, and the theme switch in Modern's phone menu reads as a normal sentence. In Modern, the projects' circle is sized to the screen, so the heading, the circle and the arrows fit on one laptop screen (1440 × 900) after a menu jump. The class books sit low enough that the big "Year 1" above them stays readable.

Speed (30 December 2026, native Chrome): the text and buttons answer after about 0.6 s on a computer and about 0.8 s on a phone slowed four times. On touch devices the 3D only starts loading after the whole page has loaded; the opening shows its picture of the robot until then.
