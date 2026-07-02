export type ItemId = number;

export const ItemKind = {
  RentImmunity: "RentImmunity",
  DiscardOpponentItem: "DiscardOpponentItem",
  StealOpponentItem: "StealOpponentItem",
} as const;

export type ItemKind =
  (typeof ItemKind)[keyof typeof ItemKind];

export interface ItemDefinition {
  readonly id: ItemId;
  readonly kind: ItemKind;
  readonly name: string;
  readonly description: string;
  readonly icon: string;
  readonly shopPrice: number;
}

export const ITEMS: readonly ItemDefinition[] = [
  {
    id: 1,
    kind: ItemKind.RentImmunity,
    name: "免租卡",
    description: "持有期间，下次付租金时自动免单并消耗。",
    icon: "🛡️",
    shopPrice: 500,
  },
  {
    id: 2,
    kind: ItemKind.DiscardOpponentItem,
    name: "废弃卡",
    description: "指定一名对手，随机丢弃其一张道具。",
    icon: "🗑️",
    shopPrice: 800,
  },
  {
    id: 3,
    kind: ItemKind.StealOpponentItem,
    name: "夺取卡",
    description: "指定对手及其背包中的一张道具，将其转移给你。",
    icon: "🎯",
    shopPrice: 1200,
  },
] as const;

const itemById = new Map(
  ITEMS.map((item) => [item.id, item])
);

export function getItem(id: ItemId): ItemDefinition {
  const item = itemById.get(id);

  if (!item) {
    throw new Error(`Unknown item: ${id}`);
  }

  return item;
}

export function groupInventory(
  inventory: readonly ItemId[]
): Map<ItemId, number> {
  const counts = new Map<ItemId, number>();

  for (const itemId of inventory) {
    counts.set(itemId, (counts.get(itemId) ?? 0) + 1);
  }

  return counts;
}
