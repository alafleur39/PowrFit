import { describe, expect, it } from "vitest";

import { EXERCISES, allVideoTopics, isVideoTopic, videoQuery } from "@/lib/strength";

describe("videoQuery", () => {
  it("knows the fixed topics", () => {
    expect(videoQuery("comeback")).toBe("how to get back into lifting after a break");
    expect(videoQuery("beginner")).toBe("beginner strength training program explained");
    expect(videoQuery("balance:push-pull")).toBe("balancing push and pull exercises for shoulder health");
  });

  it("builds plateau and form searches from the catalog name", () => {
    expect(videoQuery("plateau:barbell-bench-press")).toBe("how to break a barbell bench press plateau");
    expect(videoQuery("form:romanian-deadlift")).toBe("romanian deadlift proper form tutorial");
    expect(videoQuery("form:stair-climber")).toBe("stair climber proper form tutorial");
  });

  it("keeps every 1.0 plateau topic and adds form topics for 1.1 exercises (1.1-C)", () => {
    // 1.0 may still ask for a plateau on an exercise 1.1 logs by reps or time.
    expect(isVideoTopic("plateau:push-up")).toBe(true);
    expect(isVideoTopic("plateau:plank")).toBe(true);
    expect(isVideoTopic("plateau:assisted-pull-up")).toBe(true);
    // New weight-tracked exercises get one; new holds and stretches don't.
    expect(isVideoTopic("plateau:dumbbell-6-way-shoulder-raise")).toBe(true);
    expect(isVideoTopic("plateau:side-plank")).toBe(false);
    expect(isVideoTopic("plateau:childs-pose")).toBe(false);
    expect(videoQuery("form:side-plank")).toBe("side plank proper form tutorial");
    expect(isVideoTopic("form:worlds-greatest-stretch")).toBe(true);
  });

  it.each([
    ["an unknown exercise", "form:zercher-squat"],
    ["a plateau on cardio", "plateau:stair-climber"],
    ["an unknown kind", "tips:barbell-bench-press"],
    ["extra parts", "form:barbell-bench-press:x"],
    ["a bare kind", "form"],
    ["free text", "how to bench 500"],
    ["an empty string", ""],
    ["an inherited property", "toString"],
    ["a prototype key", "__proto__"],
  ])("rejects %s", (_name, topic) => {
    expect(videoQuery(topic)).toBeNull();
    expect(isVideoTopic(topic)).toBe(false);
  });
});

describe("allVideoTopics", () => {
  const topics = allVideoTopics();

  it("lists every topic once, each with search words", () => {
    expect(new Set(topics).size).toBe(topics.length);
    for (const topic of topics) expect(videoQuery(topic), topic).not.toBeNull();
  });

  it("stays small enough to cache: 3 fixed, a plateau per 1.0 strength or weight-tracked exercise, a form per exercise", () => {
    // 125 strength exercises from 1.0 plus the 2 weight-tracked ones 1.1 added.
    const plateaus = topics.filter((topic) => topic.startsWith("plateau:"));
    expect(plateaus).toHaveLength(127);
    expect(topics).toHaveLength(3 + plateaus.length + EXERCISES.length);
    // Each topic is at most one cached /api/videos answer; 350 keeps the CDN
    // cache small (raised from 300 in 1.1-C for the new catalog entries).
    expect(topics.length).toBeLessThan(350);
  });
});
