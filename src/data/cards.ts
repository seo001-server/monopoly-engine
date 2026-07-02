import { CardType } from "@/engine/domain/Card";

import type { Card } from "@/engine/domain/Card";
import type { CardPools } from "@/engine/domain/Card";

import type { RandomService } from "@/engine/services/RandomService";

export const chanceCards: readonly Card[] = [
  {
    id: 1,
    type: CardType.Chance,
    title: "前进 3 步",
    description: "Advance 3 spaces",
    effect: { kind: "MOVE", steps: 3 },
  },
  {
    id: 2,
    type: CardType.Chance,
    title: "后退 3 步",
    description: "Go back 3 spaces",
    effect: { kind: "MOVE", steps: -3 },
  },
  {
    id: 3,
    type: CardType.Chance,
    title: "直达起点",
    description: "Go to Start",
    effect: { kind: "MOVE_TO", tileId: 0 },
  },
  {
    id: 4,
    type: CardType.Chance,
    title: "进监狱",
    description: "Go to Jail",
    effect: { kind: "JAIL" },
  },
  {
    id: 5,
    type: CardType.Chance,
    title: "银行分红",
    description: "Receive $150",
    effect: { kind: "RECEIVE", amount: 150 },
  },
  {
    id: 6,
    type: CardType.Chance,
    title: "Doctor Fee",
    description: "Pay $50",
    effect: { kind: "PAY", amount: 50 },
  },
  {
    id: 7,
    type: CardType.Chance,
    title: "出狱卡",
    description: "Get out of jail free",
    effect: { kind: "GET_OUT_OF_JAIL" },
  },
  {
    id: 8,
    type: CardType.Chance,
    title: "房屋维修",
    description: "Pay $40 per house, $115 per hotel",
    effect: { kind: "REPAIRS", perHouse: 40, perHotel: 115 },
  },
];

export const communityCards: readonly Card[] = [
  {
    id: 101,
    type: CardType.Community,
    title: "银行错误",
    description: "Collect $200",
    effect: { kind: "RECEIVE", amount: 200 },
  },
  {
    id: 102,
    type: CardType.Community,
    title: "医院费用",
    description: "Pay $100",
    effect: { kind: "PAY", amount: 100 },
  },
  {
    id: 103,
    type: CardType.Community,
    title: "生日礼物",
    description: "Collect $10 from each player",
    effect: { kind: "COLLECT_FROM_EACH", perPlayer: 10 },
  },
  {
    id: 104,
    type: CardType.Community,
    title: "进监狱",
    description: "Go to Jail",
    effect: { kind: "JAIL" },
  },
  {
    id: 105,
    type: CardType.Community,
    title: "遗产",
    description: "Receive $100",
    effect: { kind: "RECEIVE", amount: 100 },
  },
  {
    id: 106,
    type: CardType.Community,
    title: "股票分红",
    description: "Receive $50",
    effect: { kind: "RECEIVE", amount: 50 },
  },
  {
    id: 107,
    type: CardType.Community,
    title: "出狱卡",
    description: "Get out of jail free",
    effect: { kind: "GET_OUT_OF_JAIL" },
  },
  {
    id: 108,
    type: CardType.Community,
    title: "房屋维修",
    description: "Pay $25 per house, $100 per hotel",
    effect: { kind: "REPAIRS", perHouse: 25, perHotel: 100 },
  },
];


const cardCatalog = new Map<number, Card>([
  ...chanceCards.map((card) => [card.id, card] as const),
  ...communityCards.map((card) => [card.id, card] as const),
]);

export function getCardDefinition(cardId: number): Card {
  const card = cardCatalog.get(cardId);

  if (!card) {
    throw new Error(`Unknown card id: ${cardId}`);
  }

  return card;
}

function shuffleIds(
  ids: readonly number[],
  random: RandomService
): number[] {
  const deck = [...ids];

  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swapIndex = random.nextInt(0, index);
    const current = deck[index]!;
    deck[index] = deck[swapIndex]!;
    deck[swapIndex] = current;
  }

  return deck;
}

export function createCardPools(
  random: RandomService
): CardPools {
  return {
    chance: shuffleIds(
      chanceCards.map((card) => card.id),
      random
    ),
    community: shuffleIds(
      communityCards.map((card) => card.id),
      random
    ),
    chanceDiscard: [],
    communityDiscard: [],
  };
}
