// How an exercise's sets are logged (1.1 shared contract, tickets 1.1-C and
// 1.1-D). Pure types and one helper, with no imports, so types.ts can use it.
// Both tickets create this file with exactly this content so their branches
// merge cleanly; change it only in a follow-up after both have merged.

/**
 * weight      weight × reps, as in 1.0 (barbell, dumbbell, cable, machine)
 * bodyweight  reps, plus optional added weight (pull-up, dip, push-up)
 * reps        reps only, no weight field (burpee, dynamic stretches)
 * assisted    reps with an assist weight that helps you (assisted pull-up machine)
 * time        a held time (plank, wall sit, static stretches)
 */
export const TRACKING_TYPES = ["weight", "bodyweight", "reps", "assisted", "time"] as const;
export type TrackingType = (typeof TRACKING_TYPES)[number];

/** What a saved strength set's `weight` means. Missing: an external load, as in 1.0. */
export const SET_LOADS = ["bodyweight", "assisted"] as const;
export type SetLoad = (typeof SET_LOADS)[number];

export const STRETCH_KINDS = ["dynamic", "static"] as const;
export type StretchKind = (typeof STRETCH_KINDS)[number];

/** How new sets of an exercise are logged. Missing means "weight". Cardio machines ignore it. */
export function trackingOf(exercise: { tracking?: TrackingType } | undefined): TrackingType {
  return exercise?.tracking ?? "weight";
}
