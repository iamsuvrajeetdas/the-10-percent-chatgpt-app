import type {
  FlowerState,
  PatternState,
  PublicPersonContext,
  RelationshipDuration,
  RelationshipType,
  TrustPosition,
  WidgetPayload,
} from "./types.js";

interface InternalPersonRecord {
  id: string;
  fullName: string;
  handle: string;
  socialPlatform: string;
  city: string;
  knownCount: number;
  vouchCount: number;
  introduceCount: number;
  willNotVouchCount: number;
  independentBranchCount: number;
  currentMemberContribution?: {
    relationshipType: RelationshipType;
    duration: RelationshipDuration;
    position: TrustPosition;
  };
}

const people = new Map<string, InternalPersonRecord>([
  [
    "prs_rahul_7fk2",
    {
      id: "prs_rahul_7fk2",
      fullName: "Rahul Sharma",
      handle: "@rahul.sharma",
      socialPlatform: "Instagram",
      city: "Bengaluru, India",
      knownCount: 8,
      vouchCount: 3,
      introduceCount: 1,
      willNotVouchCount: 2,
      independentBranchCount: 4,
    },
  ],
  [
    "prs_arjun_m4p9",
    {
      id: "prs_arjun_m4p9",
      fullName: "Arjun Mehta",
      handle: "@arjunmehta",
      socialPlatform: "LinkedIn",
      city: "Mumbai, India",
      knownCount: 6,
      vouchCount: 4,
      introduceCount: 2,
      willNotVouchCount: 0,
      independentBranchCount: 4,
    },
  ],
  [
    "prs_sameer_q2w8",
    {
      id: "prs_sameer_q2w8",
      fullName: "Sameer Khan",
      handle: "@sameerk",
      socialPlatform: "Instagram",
      city: "Delhi, India",
      knownCount: 2,
      vouchCount: 1,
      introduceCount: 0,
      willNotVouchCount: 0,
      independentBranchCount: 1,
    },
  ],
]);

const processedMutations = new Map<string, unknown>();
const contextRequests = new Set<string>();
let stateVersion = 1;
let flower: FlowerState = {
  name: "Liora",
  level: 4,
  waterLevel: 62,
  lastWateredLabel: "Today",
  stateVersion: 1,
};

export function derivePattern(person: InternalPersonRecord): PatternState {
  if (person.knownCount < 2) return "INSUFFICIENT_DATA";
  if (
    person.willNotVouchCount >= 2 &&
    person.independentBranchCount >= 3
  ) {
    return "ADDITIONAL_CONTEXT_RECOMMENDED";
  }
  if (
    person.knownCount >= 5 &&
    person.vouchCount + person.introduceCount >= 4 &&
    person.independentBranchCount >= 3
  ) {
    return "POSITIVE_PATTERN";
  }
  return "LIMITED_CONTEXT";
}

function publicContext(person: InternalPersonRecord): PublicPersonContext {
  const initials = person.fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return {
    id: person.id,
    fullName: person.fullName,
    initials,
    handle: person.handle,
    socialPlatform: person.socialPlatform,
    city: person.city,
    knownCount: person.knownCount,
    vouchCount: person.vouchCount,
    introduceCount: person.introduceCount,
    patternState: derivePattern(person),
    currentMemberPosition: person.currentMemberContribution?.position ?? null,
  };
}

export function searchPeople(query: string): PublicPersonContext[] {
  const needle = query.trim().toLocaleLowerCase();
  if (needle.length < 2 || /[*%_]/.test(needle)) return [];

  return [...people.values()]
    .filter((person) => {
      const name = person.fullName.toLocaleLowerCase();
      const handle = person.handle.toLocaleLowerCase();
      return name === needle || name.startsWith(needle) || handle === needle;
    })
    .slice(0, 3)
    .map(publicContext);
}

export function getPerson(personId: string): PublicPersonContext | null {
  const person = people.get(personId);
  return person ? publicContext(person) : null;
}

export function getWidgetPayload(
  view: WidgetPayload["view"],
  personId?: string,
): WidgetPayload {
  const selected = personId ? getPerson(personId) : null;
  return {
    view: selected && view === "home" ? "person" : view,
    member: {
      chosenName: "Asha",
      role: "MEMBER",
      access: "AUTHORIZED_DEMO",
    },
    metrics: {
      peopleEstablished: 14,
      vouchCount: 5,
      introduceCount: 2,
    },
    person: selected,
    flower: { ...flower },
    stateVersion,
  };
}

export function contributeTrust(input: {
  personId: string;
  relationshipType: RelationshipType;
  duration: RelationshipDuration;
  position: TrustPosition;
  mutationId: string;
}): { person: PublicPersonContext; stateVersion: number; replayed: boolean } {
  const replay = processedMutations.get(input.mutationId);
  if (replay) {
    return { ...(replay as ReturnType<typeof contributeTrust>), replayed: true };
  }

  const person = people.get(input.personId);
  if (!person) throw new Error("PERSON_NOT_FOUND");

  const previous = person.currentMemberContribution?.position;
  if (!previous) person.knownCount += 1;
  if (previous === "VOUCH") person.vouchCount = Math.max(0, person.vouchCount - 1);
  if (previous === "WOULD_INTRODUCE") {
    person.introduceCount = Math.max(0, person.introduceCount - 1);
  }
  if (previous === "WILL_NOT_VOUCH") {
    person.willNotVouchCount = Math.max(0, person.willNotVouchCount - 1);
  }

  if (input.position === "VOUCH") person.vouchCount += 1;
  if (input.position === "WOULD_INTRODUCE") person.introduceCount += 1;
  if (input.position === "WILL_NOT_VOUCH") person.willNotVouchCount += 1;

  person.currentMemberContribution = {
    relationshipType: input.relationshipType,
    duration: input.duration,
    position: input.position,
  };
  stateVersion += 1;
  const result = {
    person: publicContext(person),
    stateVersion,
    replayed: false,
  };
  processedMutations.set(input.mutationId, result);
  return result;
}

export function requestContext(input: {
  personId: string;
  mutationId: string;
}): { personId: string; status: "QUEUED"; stateVersion: number; replayed: boolean } {
  const replay = processedMutations.get(input.mutationId);
  if (replay) {
    return { ...(replay as ReturnType<typeof requestContext>), replayed: true };
  }
  if (!people.has(input.personId)) throw new Error("PERSON_NOT_FOUND");
  contextRequests.add(input.personId);
  stateVersion += 1;
  const result = {
    personId: input.personId,
    status: "QUEUED" as const,
    stateVersion,
    replayed: false,
  };
  processedMutations.set(input.mutationId, result);
  return result;
}

export function waterFlower(mutationId: string): {
  flower: FlowerState;
  stateVersion: number;
  replayed: boolean;
} {
  const replay = processedMutations.get(mutationId);
  if (replay) {
    return { ...(replay as ReturnType<typeof waterFlower>), replayed: true };
  }
  flower = {
    ...flower,
    waterLevel: Math.min(100, flower.waterLevel + 18),
    lastWateredLabel: "Just now",
    stateVersion: flower.stateVersion + 1,
  };
  stateVersion += 1;
  const result = { flower: { ...flower }, stateVersion, replayed: false };
  processedMutations.set(mutationId, result);
  return result;
}
