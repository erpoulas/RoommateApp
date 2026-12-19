# Spruce

**A gamified chore app that keeps roommates fair, and friends.**

**It's live:** [try the demo](https://roommate-app-flax.vercel.app/demo) without signing up, or [make an account](https://roommate-app-flax.vercel.app) for your own household.

Spruce turns shared housework into a game. Everyone sees who is doing what and when it's due, earns karma for finishing chores, and climbs the household leaderboard.

![Spruce on a phone: home, tasks, calendar, weekly roundup and leaderboard](app-images/phone-pages.jpg)

## Our goal
Our goal for this project is to minimize conflicts caused by cleaning schedule challenges in college living situations. We aim to develop a more efficient and user-friendly scheduling system that prioritizes fairness and accountability among roommates.

## Why we made Spruce
Living with roommates often goes wrong over small things: the dishes nobody claims, the trash that's always "someone else's turn", and the awkward message asking for help. Group chats bury it, and a paper chore chart on the fridge stops being updated after a week.

We made Spruce for college students and anyone else who shares a home. It gives a household:

- **Fairness.** Chores can be handed out at random, so nobody has to be the boss.
- **Accountability.** The weekly roundup shows what got done and who did it.
- **Motivation.** Karma points and a leaderboard make chores feel less like chores.
- **Less awkwardness.** The app sends the reminder, so you don't have to write the message.
- **One place for the house.** Chores, guests, rent and house dinners share one calendar.

## Features
| Feature | What it does |
| --- | --- |
| Tasks | Daily, weekly and monthly chores that come back by themselves after they're done |
| Randomize | Gives every unclaimed chore to a random roommate |
| Karma and leaderboard | 100 karma and some confetti for each finished chore, ranked within your household |
| Group calendar | A month of chores, guests, bills and events, with repeats |
| Weekly round-up | Who's winning and losing this week, who did what, what's left, and past weeks |
| Rewards | The loser of the week does something for the winner, like buying drinks. The house picks what. |
| Hearts | Three a month, for exams, trips or sick days. A heart keeps you from losing the week and from getting random chores. Using the last one costs 100 karma. |
| Your account | Pick your avatar color, change your password, log out, or delete your account |
| Reminders | Nudge a roommate inside the app, or with a push notification |
| Households | Join your roommates with a 6-digit code |
| Demo | Try everything in a sample household, without signing up |

![The group calendar on a computer](app-images/group-calendar.jpg)

## Tech stack
| Part | Tools |
| --- | --- |
| Server | Node.js, Express |
| Database | PostgreSQL, pg-promise |
| Pages | Handlebars, Bootstrap 5, CSS, JavaScript |
| Accounts | express-session, stored in the database, with passwords hashed by bcrypt and a limit on wrong tries |
| Notifications | Web Push, with a service worker |
| Tests | Mocha, Chai |
| Hosting | Vercel runs the app, Neon hosts the database |
| Local setup | Docker Compose |
| Design | Figma |

### How the code is organized
Each file in `ProjectSourceCode/src` has one job:

- `index.js` sets up the server, accounts and households, and `database.js` connects to the database.
- `tasks.js`, `events.js`, `reminders.js`, `rewards.js`, `hearts.js`, `accounts.js` and `notifications.js` are small classes. Each one looks after its own part of the database.
- `calendar.js` and `dates.js` work out what happens on which day, `roundup.js` who won and lost the week, and `avatars.js` who gets which color.
- `demo.js` creates and cleans up the sample households.
- `routes/` connects web addresses to pages, with one file per feature.
- `views/` holds the pages.

The styles, images and browser scripts are in `ProjectSourceCode/public`.

## Run it on your computer
You need [Docker](https://www.docker.com/products/docker-desktop/).

1. Create a file called `.env` in `ProjectSourceCode`:

   ```
   POSTGRES_HOST=db
   POSTGRES_PORT=5432
   POSTGRES_DB=spruce
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=choose-a-password
   SESSION_SECRET=choose-a-long-random-text
   ```

2. Start the app. This also runs the tests.

   ```
   cd ProjectSourceCode
   docker compose up
   ```

3. Open http://localhost:3000, or http://localhost:3000/demo to try it without signing up. Each demo household is deleted after a day.

**Updating from an older version?** The database has new tables. Run `docker compose down -v` once to rebuild it. This deletes your local data.

### Push notifications (optional)
Reminders always show up inside the app. To send them as push notifications too, run `npx web-push generate-vapid-keys` once and add both keys to `.env`:

```
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
```

Keep the private key secret. Browsers only allow notifications on `localhost` or an `https` address, and iPhones only after the app is added to the Home Screen.

## Deployment
Spruce is live at [roommate-app-flax.vercel.app](https://roommate-app-flax.vercel.app). [Vercel](https://vercel.com) runs the app and publishes every push to `main`. [Neon](https://neon.com) hosts the PostgreSQL database. Both are on a free plan.

To put up your own copy:

1. Create a database on Neon and copy its pooled address (it starts with `postgresql://`).
2. On Vercel, add a new project from this repository and set its **Root Directory** to `ProjectSourceCode`.
3. Add these environment variables: `DATABASE_URL` (the address), `SESSION_SECRET` (a long random text), and `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` for push notifications.
4. In [vercel.json](ProjectSourceCode/vercel.json), set `regions` to the [Vercel region](https://vercel.com/docs/regions) closest to your database.
5. Deploy. This creates the tables too.

## Design and planning
- [App proposal presentation](https://docs.google.com/presentation/d/17TcnWHy2mB_vClbLAPpuz7lBqJ3q0ctNeBcWGRcaYcU/edit?usp=sharing)
- [Initial Figma app mockup](https://www.figma.com/design/h1DYk595fd7bzPT30PCPFL/Untitled?node-id=0-1&t=Frz4uOJLe1aDKqEf-0)
- [Future implementation design (Figma prototype)](https://www.figma.com/proto/m3pE2Os6Lo8diyJmlAYA04/Untitled?node-id=1-2&p=f&t=ac6xwuvMJWMKXFJq-0&scaling=scale-down&content-scaling=fixed&page-id=0%3A1&starting-point-node-id=1%3A2)

## Credits
Our teammate [@emta6](https://github.com/emta6) made the Figma designs that the look of the app is based on.
