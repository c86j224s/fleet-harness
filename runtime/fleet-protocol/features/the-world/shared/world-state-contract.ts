import {
  isWorldAdmiralHat,
  type WorldAdmiralHat,
} from "../../workspace/shared/avatars.js";

/**
 * 「더 월드 (The World)」 전역 영속 상태·사령관 마을 꾸미기 계약 및 방향 1 모자 우선순위 공유 계약.
 *
 * 호스트(Node), 콘솔 브라우저, 데스크톱 컴패니언이 함께 소비하는 순수 TypeScript 계층이다.
 * Node 전용 API·DOM 전역·원시 파일시스템 경로는 절대 포함하지 않는다.
 */

export const THE_WORLD_CHANNEL = "the-world" as const;

export const THE_WORLD_STATE_PATH = "/api/v1/the-world/state" as const;

export const THE_WORLD_STATE_VERSION = 1 as const;

export const WORLD_WEATHER_MODES = ["clear", "sakura", "rain", "snow"] as const;
export type WorldWeatherMode = (typeof WORLD_WEATHER_MODES)[number];

/** 파일 누락·손상·잘못된 값 시 기본 외형(산타모자 미착용)으로 안전 폴백하는 기본 날씨. */
export const DEFAULT_WORLD_WEATHER_MODE: WorldWeatherMode = "clear";

export const DEFAULT_WORLD_AURORA_ENABLED = true as const;

export const WORLD_WEATHER_LEGACY_STORAGE_KEY = "fleet.theWorld.weatherMode.v2" as const;
export const WORLD_AURORA_LEGACY_STORAGE_KEY = "fleet.theWorld.auroraEnabled.v1" as const;

export const WORLD_STAMP_IDS = [
  "first_dive",
  "squadron_flight",
  "campfire_party",
  "rain_umbrella_walk",
  "photo_snap",
  "sky_ring_combo",
  "tier5_citadel",
  "objective_celebration",
] as const;

export type WorldStampId = (typeof WORLD_STAMP_IDS)[number];

const WORLD_STAMP_ID_SET: ReadonlySet<string> = new Set(WORLD_STAMP_IDS);

export const WORLD_FISH_IDS = [
  "meadow_minnow",
  "cherry_loach",
  "star_shell",
  "golden_koi",
  "starlight_trout",
  "moon_jelly",
  "rainbow_carp",
  "message_bottle",
] as const;

export type WorldFishId = (typeof WORLD_FISH_IDS)[number];

const WORLD_FISH_ID_SET: ReadonlySet<string> = new Set(WORLD_FISH_IDS);

export const MAX_RELEASED_FISH_COUNT = 8 as const;
export const MAX_CAUGHT_FISH_COUNT = 999_999 as const;
export const MAX_MAILBOX_READ_KEYS = 200 as const;
export const MAX_MAILBOX_READ_KEY_LEN = 200 as const;
export const MAX_PINNED_DESTINATIONS = 24 as const;
export const MAX_PINNED_DESTINATION_LEN = 160 as const;
export const MAX_FOCUS_DAILY_SESSIONS = 99 as const;

/** 사령관 마을 분위기(바이옴) 테마. */
export const WORLD_VILLAGE_BIOMES = ["meadow", "sakura", "citadel", "autumn", "snow"] as const;
export type WorldVillageBiome = (typeof WORLD_VILLAGE_BIOMES)[number];

/** 사령관 마을 중앙 랜드마크 커스터마이징 종류. */
export const WORLD_VILLAGE_LANDMARKS = [
  "default",
  "fountain",
  "pavilion",
  "clocktower",
  "campfire-lounge",
  "trophy",
] as const;
export type WorldVillageLandmark = (typeof WORLD_VILLAGE_LANDMARKS)[number];

/** 사령관 마을 문장(Emblem) 아이콘 종류. */
export const WORLD_VILLAGE_EMBLEMS = [
  "star",
  "compass",
  "sword",
  "book",
  "gear",
  "crown",
] as const;
export type WorldVillageEmblem = (typeof WORLD_VILLAGE_EMBLEMS)[number];

export const WORLD_DISTRICT_STYLE_VARIANTS = [0, 1, 2] as const;
export type WorldDistrictStyleVariant = (typeof WORLD_DISTRICT_STYLE_VARIANTS)[number];

export const MAX_DISTRICT_NOTE_LEN = 240 as const;
export const MAX_COMMODORE_WORLD_DISTRICTS = 64 as const;
export const MAX_WORLD_DISTRICT_KEY_LEN = 160 as const;
export const MAX_WORLD_VILLAGE_SEAT = 9_999 as const;

export interface WorldOperationFlagDeployInput {
  readonly villageId: string;
  readonly districtId?: string | undefined;
  readonly commodoreId: string;
  readonly commodoreName: string;
  readonly label: string;
  readonly directive: string;
  readonly x: number;
  readonly z: number;
}

export interface WorldOperationFlag extends WorldOperationFlagDeployInput {
  readonly id: string;
  readonly createdAt: number;
}

export interface WorldFocusDailySessions {
  readonly date: string;
  readonly count: number;
}

export const WORLD_PET_SPECIES = [
  "mochi", "sprout", "flame", "cloud", "chestnut", "star", "panda", "cat", "hedgehog",
] as const;
export const WORLD_PET_FEED_TARGET = 6;
export type WorldPetSpecies = (typeof WORLD_PET_SPECIES)[number];
export interface WorldPetRewardInput {
  readonly objectiveId: string;
  readonly title: string;
  readonly giver: string;
  readonly giverId?: string;
  readonly missionCount: number;
}

export interface WorldPetGift extends WorldPetRewardInput {
  readonly candies: number;
  readonly egg: WorldPetSpecies | null;
  readonly acknowledged: boolean;
}

// 다른 화면의 동일 입력이 다음 알이나 선물에 잘못 적용되지 않도록 대상을 고정한다.
export type WorldPetCommand =
  | { readonly action: "walk"; readonly species: WorldPetSpecies | null; readonly revision: number }
  | { readonly action: "tutorial" }
  | { readonly action: "ackGift"; readonly objectiveId: string }
  | { readonly action: "feed" | "pet" | "release"; readonly current: WorldPetSpecies; readonly fed: number };
export type WorldPetAction = Exclude<WorldPetCommand["action"], "walk"> | { walk: WorldPetSpecies | null };

export interface WorldPetNest {
  readonly released: readonly WorldPetSpecies[];
  readonly walk?: { readonly species: WorldPetSpecies | null; readonly revision: number };
  readonly current: WorldPetSpecies | null;
  readonly candies: number;
  readonly fed: number;
  readonly feedTarget: 3 | typeof WORLD_PET_FEED_TARGET;
  readonly hatched: boolean;
  readonly tutorialSeen: boolean;
  readonly gifts: readonly WorldPetGift[];
  readonly queuedEggs: readonly WorldPetSpecies[];
}

export const EMPTY_WORLD_PET_NEST: WorldPetNest = {
  released: [], current: null, candies: 0, fed: 0, feedTarget: WORLD_PET_FEED_TARGET, hatched: false,
  tutorialSeen: false, gifts: [], queuedEggs: [],
};

export function isWorldPetRewardInput(value: unknown): value is WorldPetRewardInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const { objectiveId, title, giver, giverId, missionCount } = value as Record<string, unknown>;
  return typeof objectiveId === "string" && objectiveId.trim().length > 0
    && typeof title === "string" && typeof giver === "string"
    && (giverId === undefined || typeof giverId === "string")
    && typeof missionCount === "number" && Number.isSafeInteger(missionCount) && missionCount >= 0;
}

export function sanitizeWorldPetNest(raw: unknown): WorldPetNest | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const { released, current, candies, fed, hatched, tutorialSeen, gifts, queuedEggs,
    feedTarget = current === null ? WORLD_PET_FEED_TARGET : 3,
  } = raw as Record<string, unknown>;
  if (!Array.isArray(released) || released.length > WORLD_PET_SPECIES.length) return null;
  for (let i = 0; i < released.length; i++) {
    if (released[i] !== WORLD_PET_SPECIES[i]) return null;
  }
  // 목표량이 없던 저장은 돌보던 알에 한해서만 기존 3회를 유지한다.
  if (feedTarget !== WORLD_PET_FEED_TARGET && (feedTarget !== 3 || current === null)) return null;
  if (typeof candies !== "number" || !Number.isSafeInteger(candies) || candies < 0
    || typeof fed !== "number" || !Number.isInteger(fed) || fed < 0 || fed > feedTarget
    || typeof hatched !== "boolean" || (hatched && fed !== feedTarget)) return null;
  const expected = current === null ? null : WORLD_PET_SPECIES[released.length];
  if (expected === undefined || current !== expected || (!current && fed !== 0)) return null;
  // Switching companions never changes collection order or the egg in care.
  const { walk } = raw as Partial<WorldPetNest>;
  const validWalk = walk && Number.isSafeInteger(walk.revision) && walk.revision > 0
    && (walk.species === null || released.includes(walk.species));
  const progress = {
    ...(validWalk ? { walk: { species: walk.species, revision: walk.revision } } : {}),
    released: WORLD_PET_SPECIES.slice(0, released.length), current: expected, candies, fed, feedTarget, hatched,
  } as const;
  if (tutorialSeen === undefined && gifts === undefined && queuedEggs === undefined) {
    // 구버전에서는 알과 첫 별사탕을 동시에 얻었다.
    if (candies + fed > 3 || (candies + fed === 0) !== (current === null)) return null;
    return { ...EMPTY_WORLD_PET_NEST, ...progress };
  }
  if (typeof tutorialSeen !== "boolean" || !Array.isArray(gifts) || !Array.isArray(queuedEggs)) return null;
  const offset = released.length + Number(current !== null);
  if ((!current && queuedEggs.length) || offset + queuedEggs.length > WORLD_PET_SPECIES.length
    || queuedEggs.some((egg, i) => egg !== WORLD_PET_SPECIES[offset + i])) return null;
  const history: WorldPetGift[] = [];
  const seen = new Set<string>();
  for (const gift of gifts) {
    if (!isWorldPetRewardInput(gift) || seen.has(gift.objectiveId)) return null;
    const { objectiveId, title, giver, giverId, missionCount } = gift;
    const { egg, candies: amount, acknowledged } = gift as WorldPetGift;
    if (typeof acknowledged !== "boolean" || (egg === null
      ? !Number.isInteger(amount) || amount < 1 || amount > 3
      : !WORLD_PET_SPECIES.includes(egg) || amount !== 0)) return null;
    history.push({
      objectiveId, title, giver, ...(giverId !== undefined ? { giverId } : {}),
      missionCount, egg, candies: amount, acknowledged,
    });
    seen.add(objectiveId);
  }
  return { ...progress, tutorialSeen, gifts: history, queuedEggs: [...queuedEggs] };
}

export function worldPetCommand(nest: WorldPetNest, action: WorldPetAction): WorldPetCommand | null {
  if (typeof action === "object") return { action: "walk", species: action.walk, revision: nest.walk?.revision ?? 0 };
  switch (action) {
    case "tutorial": return { action };
    case "ackGift": {
      const gift = nest.gifts.find((item) => !item.acknowledged);
      return gift ? { action, objectiveId: gift.objectiveId } : null;
    }
    default: return nest.current ? { action, current: nest.current, fed: nest.fed } : null;
  }
}

export function advanceWorldPetNest(nest: WorldPetNest, command: WorldPetCommand): WorldPetNest {
  const { released, current, candies, fed, hatched, gifts, queuedEggs } = nest;
  switch (command.action) {
    case "walk":
      if (command.revision !== (nest.walk?.revision ?? 0) || command.species === (nest.walk?.species ?? null)
        || (command.species !== null && !released.includes(command.species))) return nest;
      return { ...nest, walk: { species: command.species, revision: command.revision + 1 } };
    case "tutorial":
      return nest.tutorialSeen ? nest : { ...nest, tutorialSeen: true, candies: candies + 1 };
    case "ackGift": {
      const gift = gifts.find((item) => !item.acknowledged);
      if (!gift || gift.objectiveId !== command.objectiveId) return nest;
      return { ...nest, gifts: gifts.map((item) => item === gift ? { ...item, acknowledged: true } : item) };
    }
    default:
      if (!current || command.current !== current || command.fed !== fed) return nest;
      if (command.action === "feed" && candies > 0 && fed < nest.feedTarget) return { ...nest, candies: candies - 1, fed: fed + 1 };
      if (command.action === "pet" && fed === nest.feedTarget && !hatched) return { ...nest, hatched: true };
      if (command.action === "release" && hatched) {
        return { ...nest, released: [...released, current], current: queuedEggs[0] ?? null,
          queuedEggs: queuedEggs.slice(1), fed: 0, feedTarget: WORLD_PET_FEED_TARGET, hatched: false };
      }
      return nest;
  }
}

/** 서버에서 확정한 각 단계는 한 방향으로만 진행한다. */
export function isWorldPetNestAhead(next: WorldPetNest, prev: WorldPetNest): boolean {
  if (next.walk?.revision !== prev.walk?.revision) return (next.walk?.revision ?? 0) > (prev.walk?.revision ?? 0);
  if (next.gifts.length !== prev.gifts.length) return next.gifts.length > prev.gifts.length;
  if (next.released.length !== prev.released.length) return next.released.length > prev.released.length;
  if (next.current !== prev.current) return next.current !== null;
  if (next.fed !== prev.fed) return next.fed > prev.fed;
  if (next.hatched !== prev.hatched) return next.hatched;
  if (next.tutorialSeen !== prev.tutorialSeen) return next.tutorialSeen;
  return next.candies > prev.candies || next.gifts.some((gift, i) => gift.acknowledged && !prev.gifts[i]!.acknowledged);
}

export const THE_WORLD_PERSISTED_FIELDS = [
  "weatherMode",
  "auroraEnabled",
  "unlockedStamps",
  "caughtFishCounts",
  "releasedFishIds",
  "operationFlag",
  "pinnedDestinations",
  "mailboxReadKeys",
  "focusDailySessions",
  "petNest",
] as const;

export type TheWorldPersistedField = (typeof THE_WORLD_PERSISTED_FIELDS)[number];

export function isWorldWeatherMode(value: unknown): value is WorldWeatherMode {
  return value === "clear" || value === "sakura" || value === "rain" || value === "snow";
}

export function sanitizeWorldWeatherMode(
  raw: unknown,
  fallback: WorldWeatherMode = DEFAULT_WORLD_WEATHER_MODE,
): WorldWeatherMode {
  return isWorldWeatherMode(raw) ? raw : fallback;
}

export function isWorldStampId(value: unknown): value is WorldStampId {
  return typeof value === "string" && WORLD_STAMP_ID_SET.has(value);
}

export function isWorldFishId(value: unknown): value is WorldFishId {
  return typeof value === "string" && WORLD_FISH_ID_SET.has(value);
}

export function isWorldVillageBiome(value: unknown): value is WorldVillageBiome {
  return (
    value === "meadow"
    || value === "sakura"
    || value === "citadel"
    || value === "autumn"
    || value === "snow"
  );
}

export function isWorldVillageLandmark(value: unknown): value is WorldVillageLandmark {
  return (
    value === "default"
    || value === "fountain"
    || value === "pavilion"
    || value === "clocktower"
    || value === "campfire-lounge"
    || value === "trophy"
  );
}

export function isWorldVillageEmblem(value: unknown): value is WorldVillageEmblem {
  return (
    value === "star"
    || value === "compass"
    || value === "sword"
    || value === "book"
    || value === "gear"
    || value === "crown"
  );
}

export function isWorldDistrictStyleVariant(value: unknown): value is WorldDistrictStyleVariant {
  return value === 0 || value === 1 || value === 2;
}

export function isWorldVillageSeat(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_WORLD_VILLAGE_SEAT;
}

/**
 * 목록 순서대로 마을 자리 번호를 정한다. 저장된 번호는 그대로 두고, 번호가 없거나 앞 사령관과 겹치면 가장 작은 빈 번호를 준다.
 * 호스트의 첫 배정과, 번호를 싣지 않는 옛 호스트에 붙은 화면이 같은 결과를 내도록 함께 쓴다.
 */
export function assignWorldVillageSeats(stored: readonly (number | undefined)[]): readonly number[] {
  const taken = new Set<number>();
  const kept = stored.map((seat) => {
    if (!isWorldVillageSeat(seat) || taken.has(seat)) return null;
    taken.add(seat);
    return seat;
  });
  let next = 0;
  return kept.map((seat) => {
    if (seat !== null) return seat;
    while (taken.has(next)) next += 1;
    taken.add(next);
    return next;
  });
}

export function isWorldFocusDateKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function sanitizeWorldUnlockedStamps(raw: unknown): readonly WorldStampId[] | null {
  if (!Array.isArray(raw)) return null;
  const result: WorldStampId[] = [];
  const seen = new Set<WorldStampId>();
  for (const item of raw) {
    if (isWorldStampId(item) && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

export function sanitizeWorldCaughtFishCounts(raw: unknown): Record<string, number> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (isWorldFishId(key) && typeof val === "number" && Number.isFinite(val) && val >= 1) {
      out[key] = Math.min(MAX_CAUGHT_FISH_COUNT, Math.floor(val));
    }
  }
  return out;
}

export function sanitizeWorldReleasedFishIds(raw: unknown): readonly WorldFishId[] | null {
  if (!Array.isArray(raw)) return null;
  const result: WorldFishId[] = [];
  const seen = new Set<WorldFishId>();
  for (const item of raw) {
    if (isWorldFishId(item) && !seen.has(item)) {
      seen.add(item);
      result.push(item);
      if (result.length >= MAX_RELEASED_FISH_COUNT) break;
    }
  }
  return result;
}

export function sanitizeWorldOperationFlag(raw: unknown): WorldOperationFlag | null | undefined {
  if (raw === null) return null;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const parsed = raw as Record<string, unknown>;
  if (
    typeof parsed.id !== "string"
    || typeof parsed.villageId !== "string"
    || typeof parsed.commodoreId !== "string"
    || typeof parsed.commodoreName !== "string"
    || typeof parsed.label !== "string"
    || typeof parsed.directive !== "string"
    || typeof parsed.x !== "number"
    || typeof parsed.z !== "number"
    || typeof parsed.createdAt !== "number"
    || !Number.isFinite(parsed.x)
    || !Number.isFinite(parsed.z)
    || !Number.isFinite(parsed.createdAt)
    || parsed.createdAt < 0
  ) {
    return undefined;
  }
  const id = parsed.id.trim().slice(0, 80);
  const villageId = parsed.villageId.trim().slice(0, 160);
  const commodoreId = parsed.commodoreId.trim().slice(0, 128);
  const commodoreName = parsed.commodoreName.trim().slice(0, 120);
  const label = parsed.label.trim().slice(0, 80);
  if (!id || !villageId || !commodoreId || !commodoreName) return undefined;
  const districtId =
    typeof parsed.districtId === "string" && parsed.districtId.trim().length > 0
      ? parsed.districtId.trim().slice(0, 200)
      : undefined;
  return {
    id,
    villageId,
    ...(districtId ? { districtId } : {}),
    commodoreId,
    commodoreName,
    label: label || commodoreName,
    directive: parsed.directive.trim().slice(0, 240),
    x: parsed.x,
    z: parsed.z,
    createdAt: Math.floor(parsed.createdAt),
  };
}

export function sanitizeWorldPinnedDestinations(raw: unknown): readonly string[] | null {
  if (!Array.isArray(raw)) return null;
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (trimmed.length > 0 && trimmed.length <= MAX_PINNED_DESTINATION_LEN && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
      if (result.length >= MAX_PINNED_DESTINATIONS) break;
    }
  }
  return result;
}

export function sanitizeWorldMailboxReadKeys(raw: unknown): readonly string[] | null {
  if (!Array.isArray(raw)) return null;
  const result: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === "string" && item.length > 0 && item.length <= MAX_MAILBOX_READ_KEY_LEN && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result.slice(-MAX_MAILBOX_READ_KEYS);
}

export function sanitizeWorldFocusDailySessions(raw: unknown): WorldFocusDailySessions | null | undefined {
  if (raw === null) return null;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const parsed = raw as Record<string, unknown>;
  if (!isWorldFocusDateKey(parsed.date)) return undefined;
  if (typeof parsed.count !== "number" || !Number.isFinite(parsed.count) || parsed.count < 0) return undefined;
  return {
    date: parsed.date,
    count: Math.min(MAX_FOCUS_DAILY_SESSIONS, Math.floor(parsed.count)),
  };
}

export function sanitizeCommodoreDistrictStyles(
  raw: unknown,
): Record<string, WorldDistrictStyleVariant> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out: Record<string, WorldDistrictStyleVariant> = {};
  let count = 0;
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= MAX_COMMODORE_WORLD_DISTRICTS) break;
    if (key.length > 0 && key.length <= MAX_WORLD_DISTRICT_KEY_LEN && isWorldDistrictStyleVariant(val)) {
      out[key] = val;
      count += 1;
    }
  }
  return out;
}

export function sanitizeCommodoreDistrictNotes(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out: Record<string, string> = {};
  let count = 0;
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= MAX_COMMODORE_WORLD_DISTRICTS) break;
    if (key.length > 0 && key.length <= MAX_WORLD_DISTRICT_KEY_LEN && typeof val === "string") {
      const trimmed = val.trim().slice(0, MAX_DISTRICT_NOTE_LEN);
      if (trimmed) {
        out[key] = trimmed;
        count += 1;
      }
    }
  }
  return out;
}

/** `district:<commodoreId>:<theaterId>` 식별자를 사령관·Theater 좌표로 분해한다. */
export function parseWorldDistrictId(
  districtId: string,
): { readonly commodoreId: string; readonly theaterId: string } | null {
  if (!districtId.startsWith("district:")) return null;
  const rest = districtId.slice("district:".length);
  const sep = rest.indexOf(":");
  if (sep <= 0 || sep >= rest.length - 1) return null;
  const commodoreId = rest.slice(0, sep);
  const theaterId = rest.slice(sep + 1);
  if (!commodoreId || !theaterId || theaterId.length > MAX_WORLD_DISTRICT_KEY_LEN) return null;
  return { commodoreId, theaterId };
}

export function formatWorldDistrictId(commodoreId: string, theaterId: string): string {
  return `district:${commodoreId}:${theaterId}`;
}

/**
 * `~/.fleet/console/the-world/state.json` 영속 스키마(v1).
 * 1차 PR의 `weatherMode`에 이어 2차 PR 공유 상태(오로라·스탬프·낚시·깃발·고정 목적지·우편함·집중)를 확장하며,
 * 원자 병합 시 미지 최상위 필드를 그대로 보존한다.
 */
export interface TheWorldPersistedState {
  readonly version: typeof THE_WORLD_STATE_VERSION;
  readonly weatherMode: WorldWeatherMode;
  readonly auroraEnabled: boolean;
  readonly unlockedStamps: readonly WorldStampId[];
  readonly caughtFishCounts: Readonly<Record<string, number>>;
  readonly releasedFishIds: readonly WorldFishId[];
  readonly operationFlag: WorldOperationFlag | null;
  readonly pinnedDestinations: readonly string[];
  readonly mailboxReadKeys: readonly string[];
  readonly petNest: WorldPetNest;
  readonly focusDailySessions: WorldFocusDailySessions | null;
  readonly updatedAt: number;
}

export function createDefaultTheWorldPersistedState(updatedAt: number): TheWorldPersistedState {
  return {
    version: THE_WORLD_STATE_VERSION,
    weatherMode: DEFAULT_WORLD_WEATHER_MODE,
    auroraEnabled: DEFAULT_WORLD_AURORA_ENABLED,
    unlockedStamps: [],
    caughtFishCounts: {},
    releasedFishIds: [],
    operationFlag: null,
    pinnedDestinations: [],
    mailboxReadKeys: [],
    petNest: EMPTY_WORLD_PET_NEST,
    focusDailySessions: null,
    updatedAt,
  };
}

export interface TheWorldStatePatch {
  readonly weatherMode?: WorldWeatherMode | undefined;
  readonly auroraEnabled?: boolean | undefined;
  readonly unlockedStamps?: readonly WorldStampId[] | undefined;
  readonly caughtFishCounts?: Readonly<Record<string, number>> | undefined;
  readonly releasedFishIds?: readonly WorldFishId[] | undefined;
  readonly operationFlag?: WorldOperationFlag | null | undefined;
  readonly pinnedDestinations?: readonly string[] | undefined;
  readonly mailboxReadKeys?: readonly string[] | undefined;
  readonly petNest?: WorldPetCommand | undefined;
  readonly focusDailySessions?: WorldFocusDailySessions | null | undefined;
}

export interface TheWorldStateResponse {
  readonly state: TheWorldPersistedState;
  /** `the-world/state.json`에 명시적으로 저장된 알려진 필드가 하나 이상 있는지 여부. */
  readonly persisted: boolean;
  /** `the-world/state.json`에 명시적으로 저장된 필드 목록(필드별 1회 `ifUnset` 이관 판별용). */
  readonly persistedFields: readonly TheWorldPersistedField[];
  readonly updatedAt: number;
}

export type TheWorldEvent = {
  readonly op: "state";
  readonly state: TheWorldPersistedState;
  readonly persisted: boolean;
  readonly persistedFields: readonly TheWorldPersistedField[];
  readonly updatedAt: number;
};

/** 3표면(더 월드·콘솔·데스크톱 컴패니언)에서 실제로 그리는 사령관 모자. `"santa"`는 파생 값이며 디스크에 저장하지 않는다. */
export type EffectiveCommodoreHat = WorldAdmiralHat | "santa" | null;

/**
 * 방향 1 사령관 모자 우선순위 단일 원천 (`선물 모자 > 날씨 산타 > 기본 외형`):
 * - 착용 가능한 선물 모자(`admiral` | `crown` | `explorer` | `flower_crown`)가 있으면 눈 날씨에도 선물 모자를 유지한다.
 * - 명시적 모자 벗김(`"none"`)은 유지한다.
 * - 선물 모자가 없는 사령관(`null` | `undefined`)은 `weatherMode === "snow"`일 때 `"santa"`를 착용하고,
 *   눈이 그치면 `null`(기본 외형: 일반 몽글 별빛 참 / 진급 퀘이커 약모 `uHat == 5`)로 복귀한다.
 */
export function resolveEffectiveCommodoreHat(
  giftHat: WorldAdmiralHat | null | undefined,
  weatherMode: WorldWeatherMode | null | undefined,
): EffectiveCommodoreHat {
  if (isWorldAdmiralHat(giftHat)) {
    return giftHat;
  }
  return weatherMode === "snow" ? "santa" : null;
}
