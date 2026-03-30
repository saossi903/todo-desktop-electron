# Task Manager To-Do (Electron)

Simple desktop to-do list with priorities (Low / Medium / High), with local JSON persistence.

## Setup

1. Install **Node.js LTS** (includes npm).
2. Open a terminal in this folder: `todo-desktop-electron`
3. Run:
   - `npm install`
   - `npm start`

## Features

- Add tasks with priority
- Edit task text and priority
- Mark tasks complete/incomplete
- Delete tasks
- Clear all completed tasks

## Data storage

Tasks are stored in a JSON file under Electron's `userData` directory:
`tasks.json`

