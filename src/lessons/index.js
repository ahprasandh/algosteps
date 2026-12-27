// Every src/lessons/<slug>.js file is picked up automatically; the file name is the topic slug
// from src/data/course.js. Files starting with "_" are ignored.
const mods = import.meta.glob(['./*.js', '!./index.js', '!./_*.js'], { eager: true })

export const lessons = Object.fromEntries(
  Object.entries(mods).map(([path, mod]) => [path.slice(2, -3), mod.default]),
)
