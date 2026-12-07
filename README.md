# SCRS — Student Course Registration System

System Analysis and Design 1 project (Fall 2026). Front end plus the analysis
documents and diagrams for the project.

The app is plain HTML, CSS and JavaScript with the simplest features so the
whole team can read it. The data is fake and lives in the browser
(localStorage). No server, no framework, no build step.

## Run it

Open the folder and double-click `index.html`. That is all.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Student | mohamed@scrs.edu | pass123 |
| Student (has a hold) | shrouk@scrs.edu | pass123 |
| Admin | admin@scrs.edu | admin123 |

Use "Reset demo data" in Admin > Records & holds to restore the starting data.

## What is in the repo

```
index.html       Login and sign-up (sliding panel)
catalog.html     Browse, search, filter
course.html      Course details: Register / Drop / Join Waitlist
profile.html     GPA, hours, current courses, waitlists, completed
timetable.html   Weekly table
admin.html       Course add/edit/delete, capacity, override, holds
css/style.css    All the styling (18 numbered parts)
js/data.js       The fake database (starting data)
js/store.js      Save/load, login memory, small lookup helpers
js/validation.js The five checks, register, drop, waitlist, admin actions, GPA
js/nav.js        Menu bar, footer, pop-up message
js/auth.js, catalog.js, course.js, profile.js, timetable.js, admin.js
                 One script per page
fonts/           Telegraf and Times fonts used by the pages
docs/            Code explanation (English and Arabic) and the project cover sheet
diagrams/        Use case, class, sequence and activity diagrams
```

Scripts must load in this order: `data.js`, `store.js`, `validation.js` (only
some pages), `nav.js`, then the page's own script. Each HTML page already does
this.

## Documentation

- `docs/SCRS-code-explained.pdf` — every function in the code explained in prose
  (English).
- `docs/SCRS-code-explained-AR.pdf` — the same explanation in Arabic.
- `docs/project-cover-sheet.jpg` — the course cover sheet for the project.

## Diagrams

- `diagrams/use-case-diagram.pdf` — actors and use cases.
- `diagrams/class-diagram.pdf` — classes, attributes, methods and relationships.
- `diagrams/sequence-diagram.pdf` — the three flows: registration, drop, and the admin adding or removing a student.
- `diagrams/activity-diagrams.pdf` — nine flows: login, search and filter, course details, register, drop, profile, timetable, add and delete course, capacity and holds.
- `diagrams/dfd.pdf` — the Level 1 data flow diagram: eight processes and five stores.

## Scope of the front end

Registration and login, profile (GPA, completed and remaining hours), browse,
search and filter, course details, validation (already completed, time
conflict, credit-hour limit, hold, capacity), register, drop, waitlist, weekly
timetable, and the admin side: add/update/delete course, capacity and override,
records and holds. Prerequisites are shown on the course page (class diagram) but not checked.

Extras that follow the diagrams: drop asks for confirmation, a student moved from the waitlist gets a notification on the profile page, the admin can add a student to a section and remove a student from a waitlist, holds have a type, and the timetable shows an empty message when there are no courses.
