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
├── README.md
├── css/
│   ├── style.css     the Modern theme: colours, layout, animation
│   └── minimal.css   the Minimal theme, loaded instead of style.css
├── js/
│   ├── contact.js    contact links (edit this to add or hide one)
│   ├── i18n.js       Khmer text and the labels used in both languages
│   ├── main.js       behaviour: language switch, demo, scroll effects, screenshots
│   ├── scene.js      the 3D landscape behind the page
│   ├── orbit.js      the turning project stage, and the window with each project's details
│   ├── cast.js       the four 3D figures on that stage, drawn from simple shapes
│   ├── orb.js        the turning globe of tools in the skills section
│   ├── shelf.js      the class books that come forward and open
│   ├── minimal.js    the project tiles and window of the Minimal theme
│   ├── effects.js    menu dock (from ThreeUI), the tilt of the experience cards, and the postcard that turns over
│   └── vendor/
│       └── three.min.js   Three.js r149, MIT licence, kept here so nothing loads from a CDN
└── images/
    ├── favicon.svg
    ├── narom-vouchlang.jpg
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

**Update, 28 December 2026:** Vouchlang asked for the concept of ThreeUI's "Kage" landing page (threeui.com): one live 3D scene behind the whole page, with a camera that travels through it as the visitor scrolls. This replaces the "heavy animation" rule and the flat road above.

- The scene is Cambodian, not Japanese: a country road past rice fields and sugar palms to an Angkor-style temple, a tuk-tuk to follow, and a large "សួស្តី" standing in the field. Dark theme is night with a moon and lamps; light theme is day.
- It is all drawn in `js/scene.js` from simple shapes. No model files or pictures. Colours are in `PALETTE`. Camera stops, one per section, are in `STOPS`.
- `js/vendor/three.min.js` (Three.js) is the only library. It is a local file, so the page still opens by double-clicking.
- `#veil` lays the page colour over the scene where there is text, and clears in the gaps between sections. Keep text easy to read in both themes when changing it.
- Slow devices get fewer pixels, then no idle movement. With reduced motion the scene is one still picture. Without WebGL the earlier flat design shows (palms, road and marquee).
- The menu dock and sliding button labels are adapted from ThreeUI Community (MIT). Keep the licence notice in `js/effects.js`.

**Projects, 28 December 2026:** Vouchlang wants the projects shown as an orbit of 3D figures, in the style of a character stage (Scrolltide's "KOMA" was the example; nothing is copied from it). Each project has a figure on a turning stone stage: a student with a phone, a technician, a student with a rating board, and a robot. The robot looks like a blueprint because the homework system is still in planning; give it solid colours when it is built. The figures are made up and show no real people, and their screens are drawings. Clicking one opens its details, which are still the `.pj` cards in `index.html`. To add a project, add a card and a `.planet` button in the same order, and a figure in `js/cast.js`; the spacing is for four. Without WebGL, plain planets going round a moon show instead.

**Experience and tools, 28 December 2026:** Vouchlang asked for ThreeUI concepts here too. Experience is a set of cards that tilt and shine, after "Holo Card" and "Engraved Certificate"; the drawings on them are SVG in `index.html`. Tools are a turning globe after "Orb Gallery" and "Constellation Field", drawn by `js/orb.js`. The globe reads its names from the list next to it, so change tools only in `index.html` and `js/i18n.js`. Only the ideas come from ThreeUI, not the code.

**Education and classes, 28 December 2026:** Education is three temple steps with the years carved in, after ThreeUI's "Numeral Plates". Classes are books on a shelf, after "Bookshelf" and "Bestsellers Book Showcase": the chosen book comes forward and opens on its lessons or topics. The cover drawings are our own SVG in `index.html`, not the real covers. To add a class, add a `.tome`, a word in `.words` and a row in `.courses`, all in the same order; the places on the shelf are for three.

**Research, 28 December 2026:** three plain cards, each with one small isometric drawing (a survey sheet and graduation cap, speech bubbles, a seal with a tick), after ThreeUI's "Isometric Illustration". An earlier version with moving lights was too complicated for Vouchlang, so keep this section simple. The drawings are SVG in `index.html` and are not charts: do not add figures or results unless Vouchlang gives them.

**Contact, 28 December 2026:** a postcard, after the contact card on ThreeUI's "Turun" page. It shows its Angkor picture, then turns over once to the message and the contact links (`js/effects.js`). With reduced motion or without JavaScript it is already turned. It is cream paper in both themes. The stamp and postmark are decoration, so keep dates and prices off them.

**Two themes, 28 December 2026:** Vouchlang asked for a second, minimalist theme next to the first one. Both have a light and a dark mode, and the button after "Contact" in the menu switches between them. Visitors see **Modern** first; a `?look=minimal` or `?look=modern` link opens one directly.

- **Modern** is everything described in this section: the 3D scene, orbit, books, globe and postcard. Its styles are `css/style.css`.
- **Minimal** is the same content with white space, large type, soft grey panels and one orange accent (`#c2410c`, dark mode `#ff8a4c`). The photo is in the opening. Projects are four tiles that open in a window (`js/minimal.js`), and things move only when the visitor scrolls or points. No 3D scripts are downloaded. Its styles are `css/minimal.css`, which replaces `style.css` completely; the colours are at the top. A first version, plain text rows in teal and cream, looked dull to Vouchlang, so keep the pictures large and the text short.
- The small script in the head of `index.html` picks the theme before the page is drawn. After adding something new to the page, style it in both files.

**Colours, 28 December 2026:** the two-colour teal and cream palette did not suit the 3D scene, so Vouchlang asked for better colours. This replaces both colour rules above.

| Use | Light (sunrise) | Dark (moonlit night) |
|---|---|---|
| Background | `#fdf1e2` | `#0b1424` |
| Cards | `#fffaf3` | `#131f33` |
| Text | `#1b2440` | `#f8eedc` |
| Highlight (buttons, markers) | `#b5400f` saffron | `#f7b545` lamplight |
| Picture panels | `#1b2440` | `#22345a` |

Page colours are at the top of `css/style.css`; scene colours (sandstone, rice, red-earth road, moon) are `PALETTE` in `js/scene.js`. Change the two together.

## Information still needed

Ask Vouchlang for these. Until they are given, leave them off the page. Do not show empty placeholders.

- [x] Full name, in English and Khmer: Narom Vouchlang, ណារុំ វួចឡាង
- [x] Public contact links: email, Telegram and GitHub are in. Facebook is skipped for now (Vouchlang's choice). No LinkedIn.
- [x] Profile photo: cropped to `images/narom-vouchlang.jpg` (ID badge and the second person at the left edge cut out). Keep the original `my_pf.jpg` out of the public repository.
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
