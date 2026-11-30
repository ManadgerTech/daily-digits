# Daily Digits

Built by Manadger Tech for the Reddit Game of the Day Hackathon 2026. Based on the Devvit Web React template (BSD-3-Clause, see LICENSE).

A daily number puzzle for Reddit, built with Devvit Web (React + Hono + Redis).

## How to play

1. Every day (UTC) there is one new puzzle: five numbers and a target.
2. Tap a number, tap an operator (+, -, x, /), then tap a second number. The two numbers are replaced by the result.
3. Reach the target in as few steps and as little time as you can. Results must be whole positive numbers.
4. Use Undo or Reset if you get stuck. When the target appears, your result is checked on the server and added to today's leaderboard.
5. Share your result as a comment on the post. Come back tomorrow to keep your streak.

## Why it works as a daily game

- The puzzle is generated from the date, so every player gets the same one, and every puzzle is generated from a real sequence of moves, so it is always solvable (checked with an exhaustive solver over 60 days in the unit tests).
- A new post is created automatically every day at 00:00 UTC.
- Daily streaks and a daily leaderboard (Redis sorted set) keep players coming back.
- Answers are verified on the server by replaying the submitted steps, so scores cannot be faked.
- Results can be shared as a comment, which makes the game social inside Reddit.

## Structure

- `src/shared/puzzle.ts`: puzzle generator and step validator (shared by client and server)
- `src/server`: Hono routes (`/api/init`, `/api/submit`, `/api/share`), daily scheduler, menu action
- `src/client`: React splash (inline post) and game (expanded view)

## Development

```
npm install
npm run test:unit
npm run build
npx devvit login
npx devvit playtest
```
