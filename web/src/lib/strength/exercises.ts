// Built-in exercise catalog and search (P1-07).
//
// The list was approved under decision D7 on 2026-10-16; machine preacher
// curl and dumbbell calf raise were added the same day for the preset
// routines (P1-10). 71 more on 2026-11-02 so gyms with different machines
// are covered (Smith machine, hack squat, pec deck, assisted and plate-loaded
// machines, as listed on PureGym's equipment pages). Ids are permanent: logs and routines store them, so
// rename an exercise's `name` if needed but never change its `id`. Search runs entirely on the device so the picker
// works offline.
// 1.1 (2026-12): calisthenics, stretches, 6-way raise; see 1.1-C. Testers'
// words ("pectoral fly", "rear delt", "triceps dips") are aliases on the
// existing entries, not renames, so ids still equal name slugs.

import type { Equipment, Exercise, MuscleGroup } from "./types";

export const EXERCISES: readonly Exercise[] = [
  // Chest
  { id: "barbell-bench-press", name: "Barbell bench press", primaryMuscle: "chest", secondaryMuscles: ["triceps", "shoulders"], equipment: "barbell", mechanic: "compound" },
  { id: "incline-barbell-bench-press", name: "Incline barbell bench press", primaryMuscle: "chest", secondaryMuscles: ["shoulders", "triceps"], equipment: "barbell", mechanic: "compound" },
  { id: "dumbbell-bench-press", name: "Dumbbell bench press", primaryMuscle: "chest", secondaryMuscles: ["triceps", "shoulders"], equipment: "dumbbell", mechanic: "compound" },
  { id: "incline-dumbbell-press", name: "Incline dumbbell press", primaryMuscle: "chest", secondaryMuscles: ["shoulders", "triceps"], equipment: "dumbbell", mechanic: "compound" },
  { id: "machine-chest-press", name: "Machine chest press", primaryMuscle: "chest", secondaryMuscles: ["triceps", "shoulders"], equipment: "machine", mechanic: "compound" },
  { id: "push-up", name: "Push-up", primaryMuscle: "chest", secondaryMuscles: ["triceps", "shoulders", "core"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },
  { id: "cable-fly", name: "Cable fly", aliases: ["chest fly", "pec fly", "pectoral fly"], primaryMuscle: "chest", secondaryMuscles: ["shoulders"], equipment: "cable", mechanic: "isolation" },
  { id: "decline-barbell-bench-press", name: "Decline barbell bench press", primaryMuscle: "chest", secondaryMuscles: ["triceps", "shoulders"], equipment: "barbell", mechanic: "compound" },
  { id: "smith-machine-bench-press", name: "Smith machine bench press", primaryMuscle: "chest", secondaryMuscles: ["triceps", "shoulders"], equipment: "machine", mechanic: "compound" },
  { id: "smith-machine-incline-press", name: "Smith machine incline press", primaryMuscle: "chest", secondaryMuscles: ["shoulders", "triceps"], equipment: "machine", mechanic: "compound" },
  { id: "incline-machine-chest-press", name: "Incline machine chest press", primaryMuscle: "chest", secondaryMuscles: ["shoulders", "triceps"], equipment: "machine", mechanic: "compound" },
  { id: "pec-deck", name: "Pec deck", aliases: ["pec fly", "pectoral fly", "chest fly machine", "butterfly"], primaryMuscle: "chest", secondaryMuscles: ["shoulders"], equipment: "machine", mechanic: "isolation" },
  { id: "dumbbell-fly", name: "Dumbbell fly", aliases: ["chest fly", "pec fly", "pectoral fly"], primaryMuscle: "chest", secondaryMuscles: ["shoulders"], equipment: "dumbbell", mechanic: "isolation" },
  { id: "low-to-high-cable-fly", name: "Low-to-high cable fly", primaryMuscle: "chest", secondaryMuscles: ["shoulders"], equipment: "cable", mechanic: "isolation" },
  { id: "wide-push-up", name: "Wide push-up", primaryMuscle: "chest", secondaryMuscles: ["shoulders", "triceps"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },
  { id: "incline-push-up", name: "Incline push-up", primaryMuscle: "chest", secondaryMuscles: ["triceps", "shoulders"], equipment: "bodyweight", mechanic: "compound", tracking: "reps" },
  { id: "decline-push-up", name: "Decline push-up", primaryMuscle: "chest", secondaryMuscles: ["shoulders", "triceps"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },
  { id: "knee-push-up", name: "Knee push-up", primaryMuscle: "chest", secondaryMuscles: ["triceps", "shoulders"], equipment: "bodyweight", mechanic: "compound", tracking: "reps" },

  // Back
  { id: "deadlift", name: "Deadlift", primaryMuscle: "back", secondaryMuscles: ["hamstrings", "glutes", "forearms"], equipment: "barbell", mechanic: "compound" },
  { id: "barbell-row", name: "Barbell row", primaryMuscle: "back", secondaryMuscles: ["biceps", "shoulders"], equipment: "barbell", mechanic: "compound" },
  { id: "one-arm-dumbbell-row", name: "One-arm dumbbell row", primaryMuscle: "back", secondaryMuscles: ["biceps"], equipment: "dumbbell", mechanic: "compound" },
  { id: "pull-up", name: "Pull-up", primaryMuscle: "back", secondaryMuscles: ["biceps", "forearms"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },
  { id: "chin-up", name: "Chin-up", primaryMuscle: "back", secondaryMuscles: ["biceps"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },
  { id: "lat-pulldown", name: "Lat pulldown", primaryMuscle: "back", secondaryMuscles: ["biceps"], equipment: "cable", mechanic: "compound" },
  { id: "seated-cable-row", name: "Seated cable row", primaryMuscle: "back", secondaryMuscles: ["biceps", "shoulders"], equipment: "cable", mechanic: "compound" },
  { id: "assisted-pull-up", name: "Assisted pull-up", primaryMuscle: "back", secondaryMuscles: ["biceps"], equipment: "machine", mechanic: "compound", tracking: "assisted" },
  { id: "seated-machine-row", name: "Seated machine row", primaryMuscle: "back", secondaryMuscles: ["biceps", "shoulders"], equipment: "machine", mechanic: "compound" },
  { id: "t-bar-row", name: "T-bar row", primaryMuscle: "back", secondaryMuscles: ["biceps", "shoulders"], equipment: "barbell", mechanic: "compound" },
  { id: "chest-supported-dumbbell-row", name: "Chest-supported dumbbell row", primaryMuscle: "back", secondaryMuscles: ["biceps", "shoulders"], equipment: "dumbbell", mechanic: "compound" },
  { id: "straight-arm-pulldown", name: "Straight-arm pulldown", primaryMuscle: "back", secondaryMuscles: ["shoulders"], equipment: "cable", mechanic: "isolation" },
  { id: "one-arm-cable-row", name: "One-arm cable row", primaryMuscle: "back", secondaryMuscles: ["biceps"], equipment: "cable", mechanic: "compound" },
  { id: "close-grip-lat-pulldown", name: "Close-grip lat pulldown", primaryMuscle: "back", secondaryMuscles: ["biceps"], equipment: "cable", mechanic: "compound" },
  { id: "back-extension", name: "Back extension", primaryMuscle: "back", secondaryMuscles: ["glutes", "hamstrings"], equipment: "bodyweight", mechanic: "isolation", tracking: "bodyweight" },
  { id: "rack-pull", name: "Rack pull", primaryMuscle: "back", secondaryMuscles: ["glutes", "hamstrings", "forearms"], equipment: "barbell", mechanic: "compound" },
  { id: "inverted-row", name: "Inverted row", aliases: ["australian pull-up", "body row"], primaryMuscle: "back", secondaryMuscles: ["biceps"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },
  { id: "dumbbell-shrug", name: "Dumbbell shrug", primaryMuscle: "back", secondaryMuscles: ["forearms"], equipment: "dumbbell", mechanic: "isolation" },
  { id: "resistance-band-row", name: "Resistance band row", primaryMuscle: "back", secondaryMuscles: ["biceps"], equipment: "band", mechanic: "compound" },
  { id: "muscle-up", name: "Muscle-up", primaryMuscle: "back", secondaryMuscles: ["chest", "triceps"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },
  { id: "superman", name: "Superman", primaryMuscle: "back", secondaryMuscles: ["glutes"], equipment: "bodyweight", mechanic: "isolation", tracking: "reps" },

  // Shoulders
  { id: "overhead-press", name: "Overhead press", primaryMuscle: "shoulders", secondaryMuscles: ["triceps", "core"], equipment: "barbell", mechanic: "compound" },
  { id: "seated-dumbbell-shoulder-press", name: "Seated dumbbell shoulder press", primaryMuscle: "shoulders", secondaryMuscles: ["triceps"], equipment: "dumbbell", mechanic: "compound" },
  { id: "lateral-raise", name: "Lateral raise", primaryMuscle: "shoulders", secondaryMuscles: [], equipment: "dumbbell", mechanic: "isolation" },
  { id: "reverse-fly-machine", name: "Reverse fly machine", aliases: ["rear delt fly", "rear deltoid fly", "reverse pec deck"], primaryMuscle: "shoulders", secondaryMuscles: ["back"], equipment: "machine", mechanic: "isolation" },
  { id: "face-pull", name: "Face pull", primaryMuscle: "shoulders", secondaryMuscles: ["back"], equipment: "cable", mechanic: "isolation" },
  { id: "band-pull-apart", name: "Band pull-apart", primaryMuscle: "shoulders", secondaryMuscles: ["back"], equipment: "band", mechanic: "isolation" },
  { id: "machine-shoulder-press", name: "Machine shoulder press", primaryMuscle: "shoulders", secondaryMuscles: ["triceps"], equipment: "machine", mechanic: "compound" },
  { id: "smith-machine-shoulder-press", name: "Smith machine shoulder press", primaryMuscle: "shoulders", secondaryMuscles: ["triceps"], equipment: "machine", mechanic: "compound" },
  { id: "arnold-press", name: "Arnold press", primaryMuscle: "shoulders", secondaryMuscles: ["triceps"], equipment: "dumbbell", mechanic: "compound" },
  { id: "cable-lateral-raise", name: "Cable lateral raise", primaryMuscle: "shoulders", secondaryMuscles: [], equipment: "cable", mechanic: "isolation" },
  { id: "machine-lateral-raise", name: "Machine lateral raise", primaryMuscle: "shoulders", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "dumbbell-front-raise", name: "Dumbbell front raise", primaryMuscle: "shoulders", secondaryMuscles: [], equipment: "dumbbell", mechanic: "isolation" },
  { id: "bent-over-reverse-fly", name: "Bent-over reverse fly", aliases: ["rear delt fly", "rear deltoid raise"], primaryMuscle: "shoulders", secondaryMuscles: ["back"], equipment: "dumbbell", mechanic: "isolation" },
  { id: "dumbbell-6-way-shoulder-raise", name: "Dumbbell 6-way shoulder raise", aliases: ["6 way raise", "six way raise", "6-way lateral raise"], primaryMuscle: "shoulders", secondaryMuscles: [], equipment: "dumbbell", mechanic: "isolation" },
  { id: "cable-rear-delt-fly", name: "Cable rear delt fly", aliases: ["rear deltoid fly", "reverse cable fly"], primaryMuscle: "shoulders", secondaryMuscles: ["back"], equipment: "cable", mechanic: "isolation" },
  { id: "pike-push-up", name: "Pike push-up", primaryMuscle: "shoulders", secondaryMuscles: ["triceps"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },

  // Biceps
  { id: "barbell-curl", name: "Barbell curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "barbell", mechanic: "isolation" },
  { id: "dumbbell-curl", name: "Dumbbell curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "dumbbell", mechanic: "isolation" },
  { id: "hammer-curl", name: "Hammer curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "dumbbell", mechanic: "isolation" },
  { id: "cable-curl", name: "Cable curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "cable", mechanic: "isolation" },
  { id: "machine-preacher-curl", name: "Machine preacher curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "machine", mechanic: "isolation" },
  { id: "ez-bar-curl", name: "EZ-bar curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "barbell", mechanic: "isolation" },
  { id: "ez-bar-preacher-curl", name: "EZ-bar preacher curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "barbell", mechanic: "isolation" },
  { id: "incline-dumbbell-curl", name: "Incline dumbbell curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "dumbbell", mechanic: "isolation" },
  { id: "concentration-curl", name: "Concentration curl", primaryMuscle: "biceps", secondaryMuscles: [], equipment: "dumbbell", mechanic: "isolation" },
  { id: "machine-biceps-curl", name: "Machine biceps curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "machine", mechanic: "isolation" },
  { id: "rope-hammer-curl", name: "Rope hammer curl", primaryMuscle: "biceps", secondaryMuscles: ["forearms"], equipment: "cable", mechanic: "isolation" },

  // Triceps
  { id: "triceps-pushdown", name: "Triceps pushdown", primaryMuscle: "triceps", secondaryMuscles: [], equipment: "cable", mechanic: "isolation" },
  { id: "overhead-cable-triceps-extension", name: "Overhead cable triceps extension", primaryMuscle: "triceps", secondaryMuscles: [], equipment: "cable", mechanic: "isolation" },
  { id: "skull-crusher", name: "Skull crusher", primaryMuscle: "triceps", secondaryMuscles: [], equipment: "barbell", mechanic: "isolation" },
  { id: "close-grip-bench-press", name: "Close-grip bench press", primaryMuscle: "triceps", secondaryMuscles: ["chest", "shoulders"], equipment: "barbell", mechanic: "compound" },
  { id: "dip", name: "Dip", aliases: ["triceps dip", "tricep dip", "parallel bar dip", "chest dip"], primaryMuscle: "triceps", secondaryMuscles: ["chest", "shoulders"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },
  { id: "rope-triceps-pushdown", name: "Rope triceps pushdown", primaryMuscle: "triceps", secondaryMuscles: [], equipment: "cable", mechanic: "isolation" },
  { id: "assisted-dip", name: "Assisted dip", primaryMuscle: "triceps", secondaryMuscles: ["chest", "shoulders"], equipment: "machine", mechanic: "compound", tracking: "assisted" },
  { id: "seated-dip-machine", name: "Seated dip machine", primaryMuscle: "triceps", secondaryMuscles: ["chest", "shoulders"], equipment: "machine", mechanic: "compound" },
  { id: "machine-triceps-extension", name: "Machine triceps extension", primaryMuscle: "triceps", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "overhead-dumbbell-triceps-extension", name: "Overhead dumbbell triceps extension", primaryMuscle: "triceps", secondaryMuscles: [], equipment: "dumbbell", mechanic: "isolation" },
  { id: "dumbbell-kickback", name: "Dumbbell kickback", primaryMuscle: "triceps", secondaryMuscles: [], equipment: "dumbbell", mechanic: "isolation" },
  { id: "bench-dip", name: "Bench dip", aliases: ["triceps dip", "chair dip"], primaryMuscle: "triceps", secondaryMuscles: ["chest", "shoulders"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },
  { id: "diamond-push-up", name: "Diamond push-up", primaryMuscle: "triceps", secondaryMuscles: ["chest", "shoulders"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight" },

  // Forearms
  { id: "wrist-curl", name: "Wrist curl", primaryMuscle: "forearms", secondaryMuscles: [], equipment: "dumbbell", mechanic: "isolation" },
  { id: "farmers-carry", name: "Farmer's carry", primaryMuscle: "forearms", secondaryMuscles: ["core", "shoulders"], equipment: "dumbbell", mechanic: "compound" },
  { id: "reverse-curl", name: "Reverse curl", primaryMuscle: "forearms", secondaryMuscles: ["biceps"], equipment: "barbell", mechanic: "isolation" },
  { id: "dead-hang", name: "Dead hang", primaryMuscle: "forearms", secondaryMuscles: ["back"], equipment: "bodyweight", mechanic: "isolation", tracking: "time" },

  // Core
  { id: "plank", name: "Plank", aliases: ["front plank", "forearm plank"], primaryMuscle: "core", secondaryMuscles: ["shoulders"], equipment: "bodyweight", mechanic: "isolation", tracking: "time" },
  { id: "hanging-leg-raise", name: "Hanging leg raise", primaryMuscle: "core", secondaryMuscles: ["forearms"], equipment: "bodyweight", mechanic: "isolation", tracking: "bodyweight" },
  { id: "cable-crunch", name: "Cable crunch", primaryMuscle: "core", secondaryMuscles: [], equipment: "cable", mechanic: "isolation" },
  { id: "ab-wheel-rollout", name: "Ab wheel rollout", primaryMuscle: "core", secondaryMuscles: ["shoulders"], equipment: "other", mechanic: "isolation" },
  { id: "ab-crunch-machine", name: "Ab crunch machine", primaryMuscle: "core", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "crunch", name: "Crunch", primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "reps" },
  { id: "decline-sit-up", name: "Decline sit-up", primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "bodyweight" },
  { id: "russian-twist", name: "Russian twist", primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "reps" },
  { id: "dead-bug", name: "Dead bug", primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "reps" },
  { id: "captains-chair-leg-raise", name: "Captain's chair leg raise", primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "bodyweight" },
  { id: "cable-woodchopper", name: "Cable woodchopper", primaryMuscle: "core", secondaryMuscles: ["shoulders"], equipment: "cable", mechanic: "isolation" },
  { id: "pallof-press", name: "Pallof press", primaryMuscle: "core", secondaryMuscles: ["shoulders"], equipment: "cable", mechanic: "isolation" },
  { id: "torso-rotation-machine", name: "Torso rotation machine", primaryMuscle: "core", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "mountain-climber", name: "Mountain climber", primaryMuscle: "core", secondaryMuscles: ["shoulders", "quads"], equipment: "bodyweight", mechanic: "compound", tracking: "reps" },
  { id: "side-plank", name: "Side plank", primaryMuscle: "core", secondaryMuscles: ["shoulders", "glutes"], equipment: "bodyweight", mechanic: "isolation", tracking: "time", perSide: true },
  { id: "hollow-body-hold", name: "Hollow body hold", primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "time" },
  { id: "l-sit", name: "L-sit", primaryMuscle: "core", secondaryMuscles: ["triceps"], equipment: "bodyweight", mechanic: "isolation", tracking: "time" },
  { id: "bicycle-crunch", name: "Bicycle crunch", primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "reps" },
  { id: "lying-leg-raise", name: "Lying leg raise", primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "reps" },
  { id: "v-up", name: "V-up", primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "reps" },
  { id: "toes-to-bar", name: "Toes to bar", primaryMuscle: "core", secondaryMuscles: ["forearms"], equipment: "bodyweight", mechanic: "isolation", tracking: "bodyweight" },

  // Quads
  { id: "barbell-back-squat", name: "Barbell back squat", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings", "core"], equipment: "barbell", mechanic: "compound" },
  { id: "front-squat", name: "Front squat", primaryMuscle: "quads", secondaryMuscles: ["glutes", "core"], equipment: "barbell", mechanic: "compound" },
  { id: "goblet-squat", name: "Goblet squat", primaryMuscle: "quads", secondaryMuscles: ["glutes", "core"], equipment: "kettlebell", mechanic: "compound" },
  { id: "leg-press", name: "Leg press", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings"], equipment: "machine", mechanic: "compound" },
  { id: "bulgarian-split-squat", name: "Bulgarian split squat", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings"], equipment: "dumbbell", mechanic: "compound" },
  { id: "leg-extension", name: "Leg extension", primaryMuscle: "quads", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "hack-squat", name: "Hack squat", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings"], equipment: "machine", mechanic: "compound" },
  { id: "smith-machine-squat", name: "Smith machine squat", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings"], equipment: "machine", mechanic: "compound" },
  { id: "dumbbell-walking-lunge", name: "Dumbbell walking lunge", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings"], equipment: "dumbbell", mechanic: "compound" },
  { id: "dumbbell-reverse-lunge", name: "Dumbbell reverse lunge", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings"], equipment: "dumbbell", mechanic: "compound" },
  { id: "dumbbell-step-up", name: "Dumbbell step-up", primaryMuscle: "quads", secondaryMuscles: ["glutes"], equipment: "dumbbell", mechanic: "compound" },
  { id: "bodyweight-squat", name: "Bodyweight squat", primaryMuscle: "quads", secondaryMuscles: ["glutes"], equipment: "bodyweight", mechanic: "compound", tracking: "reps" },
  { id: "bodyweight-lunge", name: "Bodyweight lunge", primaryMuscle: "quads", secondaryMuscles: ["glutes", "hamstrings"], equipment: "bodyweight", mechanic: "compound", tracking: "reps", perSide: true },
  { id: "jump-squat", name: "Jump squat", primaryMuscle: "quads", secondaryMuscles: ["glutes", "calves"], equipment: "bodyweight", mechanic: "compound", tracking: "reps" },
  { id: "pistol-squat", name: "Pistol squat", primaryMuscle: "quads", secondaryMuscles: ["glutes"], equipment: "bodyweight", mechanic: "compound", tracking: "bodyweight", perSide: true },
  { id: "wall-sit", name: "Wall sit", primaryMuscle: "quads", secondaryMuscles: ["glutes"], equipment: "bodyweight", mechanic: "isolation", tracking: "time" },

  // Hamstrings
  { id: "romanian-deadlift", name: "Romanian deadlift", primaryMuscle: "hamstrings", secondaryMuscles: ["glutes", "back"], equipment: "barbell", mechanic: "compound" },
  { id: "lying-leg-curl", name: "Lying leg curl", primaryMuscle: "hamstrings", secondaryMuscles: ["calves"], equipment: "machine", mechanic: "isolation" },
  { id: "seated-leg-curl", name: "Seated leg curl", primaryMuscle: "hamstrings", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "dumbbell-romanian-deadlift", name: "Dumbbell Romanian deadlift", primaryMuscle: "hamstrings", secondaryMuscles: ["glutes", "back"], equipment: "dumbbell", mechanic: "compound" },
  { id: "good-morning", name: "Good morning", primaryMuscle: "hamstrings", secondaryMuscles: ["glutes", "back"], equipment: "barbell", mechanic: "compound" },
  { id: "standing-leg-curl", name: "Standing leg curl", primaryMuscle: "hamstrings", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },

  // Glutes
  { id: "barbell-hip-thrust", name: "Barbell hip thrust", primaryMuscle: "glutes", secondaryMuscles: ["hamstrings"], equipment: "barbell", mechanic: "compound" },
  { id: "glute-bridge", name: "Glute bridge", primaryMuscle: "glutes", secondaryMuscles: ["hamstrings"], equipment: "bodyweight", mechanic: "isolation", tracking: "reps" },
  { id: "cable-kickback", name: "Cable kickback", primaryMuscle: "glutes", secondaryMuscles: ["hamstrings"], equipment: "cable", mechanic: "isolation" },
  { id: "hip-abduction-machine", name: "Hip abduction machine", primaryMuscle: "glutes", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "glute-kickback-machine", name: "Glute kickback machine", primaryMuscle: "glutes", secondaryMuscles: ["hamstrings"], equipment: "machine", mechanic: "isolation" },
  { id: "hip-thrust-machine", name: "Hip thrust machine", primaryMuscle: "glutes", secondaryMuscles: ["hamstrings"], equipment: "machine", mechanic: "compound" },
  { id: "smith-machine-hip-thrust", name: "Smith machine hip thrust", primaryMuscle: "glutes", secondaryMuscles: ["hamstrings"], equipment: "machine", mechanic: "compound" },
  { id: "cable-pull-through", name: "Cable pull-through", primaryMuscle: "glutes", secondaryMuscles: ["hamstrings"], equipment: "cable", mechanic: "compound" },
  { id: "sumo-deadlift", name: "Sumo deadlift", primaryMuscle: "glutes", secondaryMuscles: ["quads", "hamstrings", "back"], equipment: "barbell", mechanic: "compound" },
  { id: "banded-lateral-walk", name: "Banded lateral walk", primaryMuscle: "glutes", secondaryMuscles: [], equipment: "band", mechanic: "isolation" },
  { id: "single-leg-glute-bridge", name: "Single-leg glute bridge", primaryMuscle: "glutes", secondaryMuscles: ["hamstrings"], equipment: "bodyweight", mechanic: "isolation", tracking: "reps", perSide: true },

  // Calves
  { id: "standing-calf-raise", name: "Standing calf raise", primaryMuscle: "calves", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "seated-calf-raise", name: "Seated calf raise", primaryMuscle: "calves", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "dumbbell-calf-raise", name: "Dumbbell calf raise", primaryMuscle: "calves", secondaryMuscles: [], equipment: "dumbbell", mechanic: "isolation" },
  { id: "leg-press-calf-raise", name: "Leg press calf raise", primaryMuscle: "calves", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },
  { id: "smith-machine-calf-raise", name: "Smith machine calf raise", primaryMuscle: "calves", secondaryMuscles: [], equipment: "machine", mechanic: "isolation" },

  // Full body
  { id: "kettlebell-swing", name: "Kettlebell swing", primaryMuscle: "full-body", secondaryMuscles: ["glutes", "hamstrings", "core"], equipment: "kettlebell", mechanic: "compound" },
  { id: "dumbbell-thruster", name: "Dumbbell thruster", primaryMuscle: "full-body", secondaryMuscles: ["quads", "shoulders"], equipment: "dumbbell", mechanic: "compound" },
  { id: "burpee", name: "Burpee", primaryMuscle: "full-body", secondaryMuscles: ["chest", "quads", "core"], equipment: "bodyweight", mechanic: "compound", tracking: "reps" },
  { id: "kettlebell-clean-and-press", name: "Kettlebell clean and press", primaryMuscle: "full-body", secondaryMuscles: ["shoulders", "glutes"], equipment: "kettlebell", mechanic: "compound" },
  { id: "medicine-ball-slam", name: "Medicine ball slam", primaryMuscle: "full-body", secondaryMuscles: ["core", "shoulders"], equipment: "other", mechanic: "compound" },
  { id: "sled-push", name: "Sled push", primaryMuscle: "full-body", secondaryMuscles: ["quads", "glutes"], equipment: "other", mechanic: "compound" },
  { id: "jumping-jack", name: "Jumping jack", primaryMuscle: "full-body", secondaryMuscles: ["calves", "shoulders"], equipment: "bodyweight", mechanic: "compound", tracking: "reps" },

  // Dynamic stretches (1.1-C): moving stretches for a warm-up.
  { id: "arm-circles", name: "Arm circles", aliases: ["stretch", "warm up"], primaryMuscle: "shoulders", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "time", stretch: "dynamic" },
  { id: "leg-swings", name: "Leg swings", aliases: ["stretch", "warm up"], primaryMuscle: "hamstrings", secondaryMuscles: ["glutes"], equipment: "bodyweight", mechanic: "isolation", tracking: "reps", perSide: true, stretch: "dynamic" },
  { id: "hip-circles", name: "Hip circles", aliases: ["stretch", "warm up"], primaryMuscle: "glutes", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "reps", stretch: "dynamic" },
  { id: "walking-lunge-with-twist", name: "Walking lunge with twist", aliases: ["stretch", "warm up"], primaryMuscle: "quads", secondaryMuscles: ["core", "glutes"], equipment: "bodyweight", mechanic: "compound", tracking: "reps", perSide: true, stretch: "dynamic" },
  { id: "worlds-greatest-stretch", name: "World's greatest stretch", aliases: ["stretch", "warm up"], primaryMuscle: "full-body", secondaryMuscles: ["hamstrings", "glutes"], equipment: "bodyweight", mechanic: "compound", tracking: "reps", perSide: true, stretch: "dynamic" },
  { id: "inchworm", name: "Inchworm", aliases: ["stretch", "warm up"], primaryMuscle: "hamstrings", secondaryMuscles: ["shoulders", "core"], equipment: "bodyweight", mechanic: "compound", tracking: "reps", stretch: "dynamic" },
  { id: "cat-cow", name: "Cat-cow", aliases: ["stretch", "warm up"], primaryMuscle: "back", secondaryMuscles: ["core"], equipment: "bodyweight", mechanic: "isolation", tracking: "reps", stretch: "dynamic" },

  // Static stretches (1.1-C): held stretches for a cool-down.
  { id: "standing-quad-stretch", name: "Standing quad stretch", aliases: ["stretch", "cool down"], primaryMuscle: "quads", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "time", perSide: true, stretch: "static" },
  { id: "seated-hamstring-stretch", name: "Seated hamstring stretch", aliases: ["stretch", "cool down"], primaryMuscle: "hamstrings", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "time", stretch: "static" },
  { id: "kneeling-hip-flexor-stretch", name: "Kneeling hip flexor stretch", aliases: ["stretch", "cool down"], primaryMuscle: "quads", secondaryMuscles: ["glutes"], equipment: "bodyweight", mechanic: "isolation", tracking: "time", perSide: true, stretch: "static" },
  { id: "pigeon-stretch", name: "Pigeon stretch", aliases: ["stretch", "cool down"], primaryMuscle: "glutes", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "time", perSide: true, stretch: "static" },
  { id: "doorway-chest-stretch", name: "Doorway chest stretch", aliases: ["stretch", "cool down"], primaryMuscle: "chest", secondaryMuscles: ["shoulders"], equipment: "bodyweight", mechanic: "isolation", tracking: "time", stretch: "static" },
  { id: "cross-body-shoulder-stretch", name: "Cross-body shoulder stretch", aliases: ["stretch", "cool down"], primaryMuscle: "shoulders", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "time", perSide: true, stretch: "static" },
  { id: "overhead-triceps-stretch", name: "Overhead triceps stretch", aliases: ["stretch", "cool down"], primaryMuscle: "triceps", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "time", perSide: true, stretch: "static" },
  { id: "childs-pose", name: "Child's pose", aliases: ["stretch", "cool down"], primaryMuscle: "back", secondaryMuscles: ["shoulders"], equipment: "bodyweight", mechanic: "isolation", tracking: "time", stretch: "static" },
  { id: "wall-calf-stretch", name: "Wall calf stretch", aliases: ["stretch", "cool down"], primaryMuscle: "calves", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "time", perSide: true, stretch: "static" },
  { id: "cobra-stretch", name: "Cobra stretch", aliases: ["stretch", "cool down"], primaryMuscle: "core", secondaryMuscles: [], equipment: "bodyweight", mechanic: "isolation", tracking: "time", stretch: "static" },

  // Cardio (2026-11-02): logged by time plus what each machine shows.
  { id: "treadmill", name: "Treadmill", primaryMuscle: "full-body", secondaryMuscles: ["quads", "hamstrings", "calves"], equipment: "machine", mechanic: "compound", cardio: { fields: ["distance", "inclinePct", "calories"] } },
  { id: "stair-climber", name: "Stair climber", aliases: ["StairMaster", "stepmill", "stairs"], primaryMuscle: "full-body", secondaryMuscles: ["quads", "glutes", "calves"], equipment: "machine", mechanic: "compound", cardio: { fields: ["level", "floors", "calories"] } },
  { id: "elliptical", name: "Elliptical", aliases: ["cross trainer"], primaryMuscle: "full-body", secondaryMuscles: ["quads", "glutes"], equipment: "machine", mechanic: "compound", cardio: { fields: ["level", "distance", "calories"] } },
  { id: "exercise-bike", name: "Exercise bike", aliases: ["stationary bike", "upright bike", "spin bike", "cycling"], primaryMuscle: "full-body", secondaryMuscles: ["quads", "calves"], equipment: "machine", mechanic: "compound", cardio: { fields: ["level", "distance", "calories"] } },
  { id: "recumbent-bike", name: "Recumbent bike", aliases: ["cycling"], primaryMuscle: "full-body", secondaryMuscles: ["quads", "glutes"], equipment: "machine", mechanic: "compound", cardio: { fields: ["level", "distance", "calories"] } },
  { id: "air-bike", name: "Air bike", aliases: ["assault bike", "fan bike", "echo bike"], primaryMuscle: "full-body", secondaryMuscles: ["quads", "shoulders"], equipment: "machine", mechanic: "compound", cardio: { fields: ["distance", "calories"] } },
  { id: "rowing-machine", name: "Rowing machine", aliases: ["rower", "erg"], primaryMuscle: "full-body", secondaryMuscles: ["back", "quads", "biceps"], equipment: "machine", mechanic: "compound", cardio: { fields: ["distance", "calories"] } },
  { id: "ski-erg", name: "Ski erg", primaryMuscle: "full-body", secondaryMuscles: ["back", "triceps", "core"], equipment: "machine", mechanic: "compound", cardio: { fields: ["distance", "calories"] } },
  { id: "outdoor-run", name: "Outdoor run", aliases: ["running", "jog"], primaryMuscle: "full-body", secondaryMuscles: ["quads", "hamstrings", "calves"], equipment: "bodyweight", mechanic: "compound", cardio: { fields: ["distance"] } },
  { id: "walk", name: "Walk", aliases: ["walking", "hike"], primaryMuscle: "full-body", secondaryMuscles: ["quads", "calves"], equipment: "bodyweight", mechanic: "compound", cardio: { fields: ["distance"] } },
  { id: "jump-rope", name: "Jump rope", aliases: ["skipping"], primaryMuscle: "full-body", secondaryMuscles: ["calves", "shoulders"], equipment: "other", mechanic: "compound", cardio: { fields: ["calories"] } },
];

export type ExerciseFilters = {
  /** Matches the exercise's primary muscle only. */
  muscle?: MuscleGroup;
  equipment?: Equipment;
};

/**
 * Lowercases, drops apostrophes and turns other punctuation into spaces, so
 * "pull up" finds "Pull-up" and "farmers" finds "Farmer's carry".
 */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Case-insensitive search on the name and aliases. Every word in `query`
 * must appear in one of them, in any order ("press bench" finds "Barbell
 * bench press", "stairmaster" finds "Stair climber"). An empty query
 * returns every exercise that passes the filters. Results are sorted by name.
 *
 * Plurals (1.1-C): a query word longer than 3 letters loses one trailing "s",
 * so "dips" finds "Dip" and "planks" finds "Plank" ("press" becomes "pres",
 * which still matches). A 3-letter word matches as typed, or without its "s"
 * only as a whole word: "push ups" finds "Push-up" and "abs" finds "Ab wheel
 * rollout", but "abs" never matches the "ab" in "Cable" or "abduction".
 * Either way a match only ever widens, so nothing found before is lost.
 */
export function searchExercises(
  query: string,
  filters: ExerciseFilters = {},
  catalog: readonly Exercise[] = EXERCISES
): Exercise[] {
  const matchers = normalize(query).split(" ").filter(Boolean).map(wordMatcher);

  return catalog
    .filter((exercise) => {
      if (filters.muscle && exercise.primaryMuscle !== filters.muscle) return false;
      if (filters.equipment && exercise.equipment !== filters.equipment) return false;
      return [exercise.name, ...(exercise.aliases ?? [])].some((text) => {
        const name = normalize(text);
        return matchers.every((matches) => matches(name));
      });
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

/** Whether a normalized name contains one query word, allowing a plural "s" (see searchExercises). */
function wordMatcher(word: string): (name: string) => boolean {
  if (word.length > 3 && word.endsWith("s")) {
    const stem = word.slice(0, -1);
    return (name) => name.includes(stem);
  }
  if (word.length === 3 && word.endsWith("s") && !word.endsWith("ss")) {
    const stem = word.slice(0, -1);
    return (name) => name.includes(word) || name.split(" ").includes(stem);
  }
  return (name) => name.includes(word);
}
