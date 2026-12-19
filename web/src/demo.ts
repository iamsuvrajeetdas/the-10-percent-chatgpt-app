import type {
  FlowerState,
  PublicPersonContext,
  TrustPosition,
  WidgetPayload,
} from "../../server/src/types.js";
import type { ToolResult } from "./bridge.js";

const people: PublicPersonContext[] = [
  {
    id: "prs_rahul_7fk2",
    fullName: "Rahul Sharma",
    initials: "RS",
    handle: "@rahul.sharma",
    socialPlatform: "Instagram",
    city: "Bengaluru, India",
    knownCount: 8,
    vouchCount: 3,
    introduceCount: 1,
    patternState: "ADDITIONAL_CONTEXT_RECOMMENDED",
    currentMemberPosition: null,
  },
  {
    id: "prs_arjun_m4p9",
    fullName: "Arjun Mehta",
    initials: "AM",
    handle: "@arjunmehta",
    socialPlatform: "LinkedIn",
    city: "Mumbai, India",
    knownCount: 6,
    vouchCount: 4,
    introduceCount: 2,
    patternState: "POSITIVE_PATTERN",
    currentMemberPosition: null,
  },
  {
    id: "prs_sameer_q2w8",
    fullName: "Sameer Khan",
    initials: "SK",
    handle: "@sameerk",
    socialPlatform: "Instagram",
    city: "Delhi, India",
    knownCount: 2,
    vouchCount: 1,
    introduceCount: 0,
    patternState: "LIMITED_CONTEXT",
    currentMemberPosition: null,
  },
];

let flower: FlowerState = {
  name: "Liora",
  level: 4,
  waterLevel: 62,
  lastWateredLabel: "Today",
  stateVersion: 1,
};

export const demoPayload: WidgetPayload = {
  view: "home",
  member: { chosenName: "Asha", role: "MEMBER", access: "AUTHORIZED_DEMO" },
  metrics: { peopleEstablished: 14, vouchCount: 5, introduceCount: 2 },
  person: null,
  flower,
  stateVersion: 1,
};

export function demoSearch(query: string): ToolResult {
  const needle = query.trim().toLocaleLowerCase();
  const results = people.filter(
    (person) =>
      needle.length >= 2 &&
      (person.fullName.toLocaleLowerCase().startsWith(needle) ||
        person.handle.toLocaleLowerCase() === needle),
  );
  return { structuredContent: { query, results, resultCount: results.length } };
}

export function demoGetPerson(personId: string): ToolResult {
  return {
    structuredContent: {
      person: people.find((person) => person.id === personId) ?? null,
    },
  };
}

export function demoContribute(
  personId: string,
  position: TrustPosition,
): ToolResult {
  const person = people.find((item) => item.id === personId);
  if (!person) return { isError: true };
  if (!person.currentMemberPosition) person.knownCount += 1;
  if (position === "VOUCH") person.vouchCount += 1;
  if (position === "WOULD_INTRODUCE") person.introduceCount += 1;
  person.currentMemberPosition = position;
  return { structuredContent: { person: { ...person }, stateVersion: Date.now() } };
}

export function demoRequestContext(personId: string): ToolResult {
  return {
    structuredContent: { personId, status: "QUEUED", stateVersion: Date.now() },
  };
}

export function demoWaterFlower(): ToolResult {
  flower = {
    ...flower,
    waterLevel: Math.min(100, flower.waterLevel + 18),
    lastWateredLabel: "Just now",
    stateVersion: flower.stateVersion + 1,
  };
  return { structuredContent: { flower, stateVersion: Date.now() } };
}
