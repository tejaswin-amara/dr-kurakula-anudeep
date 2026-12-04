// The three Anime.js functions miniflow uses. A dynamic import() keeps a whole module, so importing
// "animejs" directly would ship all of it; this file lets the bundler keep only these.
export { createTimeline, cubicBezier, stagger } from "animejs";
