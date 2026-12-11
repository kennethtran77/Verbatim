# Verbatim
Compete with others in real-time French language exercises.

[Live deployment](https://verbatim-v13c.onrender.com/)

## Features

* Create and join real-time games
* Gamemodes:
  1. Conjugation Race

## Installation & Running

From the repository root, install dependencies:
`
npm install
`

Bundle and compile the frontend and backend source code:
`
npm run bundle
`

Serve, from the server folder with `ENV=prod` set:
`
npm run start
`

Without `PGHOST` set, the server runs without a database and does not save finished games.

## Todo
* Store user data and game logs in database
* More game modes
* Styling changes

## Screenshots

![Home](screenshots/home.png)

![Create Game](screenshots/create.png)

![Lobby](screenshots/lobby.png)

![Conjugation Race Game](screenshots/game.png)

![Game Over](screenshots/game_over.png)
