// Server va client o'rtasidagi umumiy turlar (4-bosqich: oila, reja, bozorlik...)
import type { MealKey } from "./constants";
import type { Role } from "./access";

export type NotifyMode = "all" | "today" | "off";

export type MemberDTO = {
  id: number;
  name: string;
  role: Role;
  isOwner: boolean;
  notify: NotifyMode;
  isMe: boolean;
};

export type GroupDTO = {
  id: number;
  name: string;
  type: string;
  /** Kod va taklif havolasi — hamma a'zo ko'radi (owner yangilaydi) */
  code: string;
  inviteLink: string;
  members: MemberDTO[];
};

export type MeDTO = {
  user: { id: string; name: string };
  isSuper: boolean;
  /** null = hali oilasi yo'q */
  group: { id: number; name: string; code: string } | null;
  me: { id: number; role: Role; isOwner: boolean; notify: NotifyMode; writeAccess: boolean | null; memberCount: number } | null;
};

export type VoterDTO = { id: number; name: string };

export type PlanDTO = {
  id: number;
  date: string;
  meal: MealKey;
  dishId: number | null;
  dishName: string;
  category: string | null;
  cookTime: number | null;
  cookId: number | null;
  cookName: string | null;
  setByName: string | null;
  people: number;
  status: "rejada" | "tayyor";
  up: VoterDTO[];
  down: VoterDTO[];
  /** 1 | -1 | 0 */
  myVote: number;
};

export type WishDTO = {
  dishId: number;
  dishName: string;
  category: string;
  cookTime: number;
  members: VoterDTO[];
  mine: boolean;
};

export type ShopItemDTO = {
  key: string;
  name: string;
  amount: number | null;
  unit: string;
  bought: boolean;
  boughtByName: string | null;
  ids: number[];
};

export type StatsDTO = {
  month: string;
  total: number;
  topDishes: { name: string; count: number }[];
  categories: { category: string; count: number }[];
  cooks: { name: string; count: number }[];
  mostLiked: { name: string; ups: number }[];
};

export type HistoryDTO = {
  id: number;
  dishId: number | null;
  dishName: string;
  category: string | null;
  cookName: string | null;
  cookedAt: string;
};
