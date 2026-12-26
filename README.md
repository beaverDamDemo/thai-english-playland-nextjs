# Thai English Playland

**Short English games for Thai beginners, made for the phone.** Players travel through five zones
of Thailand, and every lesson is a small game: build letters with a crane, dress a buddy, shop at a
floating market, put chips on a casino table, sink ships with past-tense verbs.

<p align="center">
  <img src=".github/assets/playland-tour.gif" width="300" alt="A tour of the app on a phone: the zone menu, the Starter map, Letter Crane, Colors, Body Builder, the Chiang Mai map, Food Market, Dress-Up Buddy, Catch the Weather, the Casino map, Chip Table, a have / has quiz, a Phuket maze quiz and the Pattaya naval battle">
</p>

## What makes it different

- **Starts from zero English.** Every instruction, question and hint also comes in Thai.
- **Mobile first.** Almost everyone plays on a phone, so every screen is built and checked at phone size.
- **Nobody gets stuck.** After two wrong taps the right answer starts to shine. Sentences are read aloud,
  with a 🔊 button to hear them again, but every game also works with the sound off.
- **Something new each time.** Questions, pictures, places and looks are picked at random on every visit,
  and harder questions come after the easy ones.
- **Progress is saved** per account: finished levels, stats per zone and achievements. Finishing a lesson
  opens the next one.

## The five zones

| Zone | Teaches | Games |
|---|---|---|
| 🌱 **Starter** | first words | Letter Crane (alphabet), Colors, Knock Knock (greetings), Animal Pipes, Body Builder, Number Magnets |
| 🐘 **Chiang Mai** | everyday words | Color Merge Garden, Food Market, Dress-Up Buddy, Opposites Memory, Catch the Weather, Night Train (days and months) |
| 🎰 **The Golden Baht Casino** | basic grammar | Beach Talk (I am / you are), Chip Table (is / am / are), Poker (have / has), Roulette (there is / are), Slot machine (this / that / these / those), Article slots (a / an / the) |
| 🏝️ **Phuket** | pronouns and sentences | Beach Picnic (me / my / you / your), Cheeky Monkey (in / on / under / next to / at), Phuket Detective (he / she / his / her), Family Tree, Island Day (eat / eats), Silly Parrot (not, don't, doesn't) |
| 🌊 **Pattaya** | verbs and questions | Clock Tower (telling time), Maze (was / were), Naval battle (past tense), Sushi Questions (do / does / did), Find your way (directions), Tank game (irregular verbs), Tuk-Tuk Ride (will / going to) |

## Built with

Next.js (React) and TypeScript, Phaser for some games, SVG and CSS for the rest, and PostgreSQL. It is
hosted on Vercel. The sections below are for developers.

## How it's built

One **Next.js** app contains both the frontend and the backend. There is no separate backend server.

| Part | Where | What |
|---|---|---|
| Frontend | `app/` (pages), `app/_games/` (games), `app/_components/` | React pages and games (Phaser, SVG). Zone and lesson URLs live in `app/zones/`. |
| Backend | `app/api/` | API routes: auth, progress, achievements, stats. Shared server code is in `app/_lib/server/`. |
| Database | PostgreSQL | Accessed from the API routes with the `postgres` library (plain SQL). Schema: `db/init/*.sql`. |

Lessons and zones are defined in `app/_games/curriculum.ts`. In each zone only the first lesson is open at the
start. Finishing a lesson unlocks the next one. The **Lesson Content** page (`/lesson-content`)
shows all the English each lesson teaches.

## Run locally

Requires Node.js and Docker (for the local database).

1. Create `.env.local` with `DATABASE_URL` pointing to the local database
   (`POSTGRES_DB`, `POSTGRES_USER` and `POSTGRES_PASSWORD` configure the Docker container).
2. `npm install`
3. First time only: `npm run db:start`, then `npm run db:schema` (starts the database and creates the tables)
4. `npm run dev`, then open http://localhost:4200

`npm run dev` starts the Docker database (`npm run db:start`) and the app. `npm run verify` runs the checks
(apostrophes, lint, type-check).

In development, **Settings → Developer Tools** has **Unlock All Lessons** and **Mark All Lessons Completed**
for testing. **Reset All Progress** undoes them. Production hides the card, and its API (`/api/dev/progress`) returns 404 there.

## Deployment

- **Hosting:** Vercel (project `english-lessons-maze`).
- **Production database:** PostgreSQL on Aiven. Its connection string is set as `DATABASE_URL` in the
  Vercel project's environment variables.
- **To deploy:** push to `master`. Vercel builds (`npm run build`, which runs `npm run verify` first) and
  deploys automatically.
- GitHub Actions (`.github/workflows/verify.yml`) runs the same checks on every push but does not deploy.
- **Database changes** are not applied by the deploy. After adding a file to `db/init/`, run `npm run db:schema`
  against the production database too (all files are safe to reapply). For example, `007_login_attempts.sql`
  creates the table behind the login limit; until it exists, logins work but are not limited.

## Accounts

- Players sign up with a username and password. An email is optional and only used for a forgotten password.
- **Forgot password:** emails a one-time link that works for 1 hour. The new password signs out every device.
  At most 3 requests per email and 10 per network in an hour. Needs `db/init/008_password_reset.sql` and these
  environment variables; without them everything about email stays hidden:
  - `SMTP_USER`: the address of a Gmail account made for the app (with 2-step verification)
  - `SMTP_PASS`: an [App password](https://myaccount.google.com/apppasswords) of that account, not its normal password
  - `APP_URL` (optional): the site's address for the links. On Vercel the production address is used by default.
  - In development the email is printed in the terminal, so no account is needed.
- **Settings → Change Password** needs the current password. Other devices are signed out.
- **Login limit:** 5 wrong passwords for one username, or 20 from one network, within 15 minutes, and login
  waits until the 15 minutes are over (HTTP 429). Wrong current passwords in Change Password count too.
  A right password clears the count. Only a hash of the IP address is stored.
- `npm run dev` must be running for the integration tests: `node --test tests/*.mjs`.
