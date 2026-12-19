export const trustPositions = [
  "KNOW",
  "VOUCH",
  "WOULD_INTRODUCE",
  "WILL_NOT_VOUCH",
] as const;

export type TrustPosition = (typeof trustPositions)[number];

export const relationshipTypes = [
  "FRIEND",
  "COLLEAGUE",
  "WORKED_TOGETHER",
  "DATED",
  "FORMER_PARTNER",
  "ACQUAINTANCE",
  "FAMILY_CONNECTION",
  "SCHOOL_OR_UNIVERSITY",
  "PROFESSIONAL_NETWORK",
  "COMMUNITY",
  "OTHER",
] as const;

export type RelationshipType = (typeof relationshipTypes)[number];

export const relationshipDurations = [
  "UNDER_6_MONTHS",
  "6_TO_12_MONTHS",
  "1_TO_3_YEARS",
  "3_TO_5_YEARS",
  "5_PLUS_YEARS",
] as const;

export type RelationshipDuration = (typeof relationshipDurations)[number];

export type PatternState =
  | "INSUFFICIENT_DATA"
  | "LIMITED_CONTEXT"
  | "POSITIVE_PATTERN"
  | "ADDITIONAL_CONTEXT_RECOMMENDED";

export interface PublicPersonContext {
  id: string;
  fullName: string;
  initials: string;
  handle: string;
  socialPlatform: string;
  city: string;
  knownCount: number;
  vouchCount: number;
  introduceCount: number;
  patternState: PatternState;
  currentMemberPosition: TrustPosition | null;
}

export interface FlowerState {
  name: string;
  level: number;
  waterLevel: number;
  lastWateredLabel: string;
  stateVersion: number;
}

export interface WidgetPayload {
  view: "home" | "person" | "contribute" | "flower";
  member: {
    chosenName: string;
    role: "MEMBER";
    access: "AUTHORIZED_DEMO";
  };
  metrics: {
    peopleEstablished: number;
    vouchCount: number;
    introduceCount: number;
  };
  person: PublicPersonContext | null;
  flower: FlowerState;
  stateVersion: number;
}
