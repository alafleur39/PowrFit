// Video topics and their search words (YouTube stage 3, V-01).
//
// The one list of topics a suggestion can have, shared by the phone (the
// "For you" card's search link) and the server (/api/videos, V-02). The
// server only accepts a topic from this list and builds the search words
// itself, so nobody can make PowrFit run arbitrary YouTube searches or fill
// the CDN cache with junk, and the number of cached answers stays bounded.
//
//   comeback · beginner · balance:push-pull
//   plateau:<exerciseId>   weight-tracked exercises (cardio, holds and
//                          stretches have no top set), plus every pre-1.1
//                          strength exercise (see PRE_1_1_PLATEAU_IDS)
//   form:<exerciseId>      every exercise

import { EXERCISES } from "./exercises";
import { trackingOf } from "./tracking";

const FIXED: Readonly<Record<string, string>> = {
  comeback: "how to get back into lifting after a break",
  "balance:push-pull": "balancing push and pull exercises for shoulder health",
  beginner: "beginner strength training program explained",
};

const EXERCISE_NAMES = new Map(EXERCISES.map((exercise) => [exercise.id, exercise.name]));

/**
 * Every non-cardio exercise id from 1.0, frozen (1.1-C). The live 1.0 app may
 * ask /api/videos for a plateau topic on any of them, including ones 1.1 now
 * logs by reps or time (push-up, plank), so these topics must never go away.
 * Exercises added from 1.1 on get a plateau topic only when tracked by weight.
 */
const PRE_1_1_PLATEAU_IDS: ReadonlySet<string> = new Set([
  "barbell-bench-press", "incline-barbell-bench-press", "dumbbell-bench-press", "incline-dumbbell-press",
  "machine-chest-press", "push-up", "cable-fly", "decline-barbell-bench-press", "smith-machine-bench-press",
  "smith-machine-incline-press", "incline-machine-chest-press", "pec-deck", "dumbbell-fly",
  "low-to-high-cable-fly", "deadlift", "barbell-row", "one-arm-dumbbell-row", "pull-up", "chin-up",
  "lat-pulldown", "seated-cable-row", "assisted-pull-up", "seated-machine-row", "t-bar-row",
  "chest-supported-dumbbell-row", "straight-arm-pulldown", "one-arm-cable-row", "close-grip-lat-pulldown",
  "back-extension", "rack-pull", "inverted-row", "dumbbell-shrug", "resistance-band-row", "overhead-press",
  "seated-dumbbell-shoulder-press", "lateral-raise", "reverse-fly-machine", "face-pull", "band-pull-apart",
  "machine-shoulder-press", "smith-machine-shoulder-press", "arnold-press", "cable-lateral-raise",
  "machine-lateral-raise", "dumbbell-front-raise", "bent-over-reverse-fly", "barbell-curl", "dumbbell-curl",
  "hammer-curl", "cable-curl", "machine-preacher-curl", "ez-bar-curl", "ez-bar-preacher-curl",
  "incline-dumbbell-curl", "concentration-curl", "machine-biceps-curl", "rope-hammer-curl",
  "triceps-pushdown", "overhead-cable-triceps-extension", "skull-crusher", "close-grip-bench-press", "dip",
  "rope-triceps-pushdown", "assisted-dip", "seated-dip-machine", "machine-triceps-extension",
  "overhead-dumbbell-triceps-extension", "dumbbell-kickback", "bench-dip", "wrist-curl", "farmers-carry",
  "reverse-curl", "plank", "hanging-leg-raise", "cable-crunch", "ab-wheel-rollout", "ab-crunch-machine",
  "crunch", "decline-sit-up", "russian-twist", "dead-bug", "captains-chair-leg-raise", "cable-woodchopper",
  "pallof-press", "torso-rotation-machine", "mountain-climber", "barbell-back-squat", "front-squat",
  "goblet-squat", "leg-press", "bulgarian-split-squat", "leg-extension", "hack-squat", "smith-machine-squat",
  "dumbbell-walking-lunge", "dumbbell-reverse-lunge", "dumbbell-step-up", "bodyweight-squat",
  "romanian-deadlift", "lying-leg-curl", "seated-leg-curl", "dumbbell-romanian-deadlift", "good-morning",
  "standing-leg-curl", "barbell-hip-thrust", "glute-bridge", "cable-kickback", "hip-abduction-machine",
  "glute-kickback-machine", "hip-thrust-machine", "smith-machine-hip-thrust", "cable-pull-through",
  "sumo-deadlift", "banded-lateral-walk", "standing-calf-raise", "seated-calf-raise", "dumbbell-calf-raise",
  "leg-press-calf-raise", "smith-machine-calf-raise", "kettlebell-swing", "dumbbell-thruster", "burpee",
  "kettlebell-clean-and-press", "medicine-ball-slam", "sled-push",
]);

const PLATEAU_IDS = new Set(
  EXERCISES.filter(
    (exercise) => !exercise.cardio && (PRE_1_1_PLATEAU_IDS.has(exercise.id) || trackingOf(exercise) === "weight")
  ).map((exercise) => exercise.id)
);

const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

/** The YouTube search words for a topic, or null when it isn't a known topic. */
export function videoQuery(topic: string): string | null {
  if (Object.hasOwn(FIXED, topic)) return FIXED[topic];
  const [kind, exerciseId, ...rest] = topic.split(":");
  if (rest.length > 0 || exerciseId === undefined) return null;
  const name = EXERCISE_NAMES.get(exerciseId);
  if (!name) return null;
  if (kind === "plateau" && PLATEAU_IDS.has(exerciseId)) return `how to break a ${lower(name)} plateau`;
  if (kind === "form") return `${lower(name)} proper form tutorial`;
  return null;
}

export function isVideoTopic(topic: string): boolean {
  return videoQuery(topic) !== null;
}

/** Every topic, for tests and for sizing the cache: about 310 since 1.1. */
export function allVideoTopics(): string[] {
  return [
    ...Object.keys(FIXED),
    ...EXERCISES.filter((exercise) => PLATEAU_IDS.has(exercise.id)).map((exercise) => `plateau:${exercise.id}`),
    ...EXERCISES.map((exercise) => `form:${exercise.id}`),
  ];
}
