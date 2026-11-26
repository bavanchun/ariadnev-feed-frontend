// The feature bundle that LazyMotion loads after the first paint. domMax, not domAnimation:
// layout animation (shared indicators, reflowing lists, the bento) and drag live only in
// domMax, and without them those animations would silently not run.
export { domMax as default } from "motion/react";
