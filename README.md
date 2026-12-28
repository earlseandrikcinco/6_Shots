# 6_Shots
A daily browser game that tests your general knowledge, you only have 6 shots.


## Overview
- **The Premise:** Answer 6 general knowledge questions, where each question represents a single bullet in a duel.
- **High-Stakes Trivia:** Get a question right, and the bullet loads into your gun; get it wrong, and it loads into the hitman's instead.
- **Win Condition:** Outsmart the hitman by securing enough rounds to survive the duel before the final trigger is pulled.
- **Tech Stack:** Built with a Rust (`axum` + `tokio`) backend in `server/` for daily question delivery and answer validation, paired with a vanilla HTML/CSS/JS frontend in `client/` *(subject to change)*.


## Running Locally
```bash
cd server
cargo run

## Credits & Data Sources
- Seed general knowledge questions adapted from [The Trivia API](https://the-trivia-api.com/) (licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)). Questions have been normalized into a local dataset (with select custom distractors and notes).
- Art and sprites drawn by hand in MS Paint.