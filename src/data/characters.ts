export type CharacterId =
  | "sun-xiaomei"
  | "qian-furen"
  | "atu-bo"
  | "jennifer"
  | "shiqiao-guizi"
  | "margaret"
  | "lin-jiaojiao"
  | "jin-kaizi"
  | "andre"
  | "brad"
  | "xiao-danny"
  | "shalong-basi";

export interface CharacterDefinition {
  readonly id: CharacterId;
  readonly name: string;
  readonly gender: "男" | "女";
  readonly region: string;
  readonly title: string;
  readonly quote: string;
  readonly tokenColor: string;
}

/** 大富翁3 全部 12 位可选角色 */
export const CHARACTERS: readonly CharacterDefinition[] = [
  {
    id: "sun-xiaomei",
    name: "孙小美",
    gender: "女",
    region: "中国大陆",
    title: "大陆姑娘",
    quote: "人家可是很厉害的喔！",
    tokenColor: "#e74c3c",
  },
  {
    id: "qian-furen",
    name: "钱夫人",
    gender: "女",
    region: "台湾",
    title: "贵妇",
    quote: "今夜做梦也会笑。",
    tokenColor: "#9b59b6",
  },
  {
    id: "atu-bo",
    name: "阿土伯",
    gender: "男",
    region: "台湾",
    title: "老农",
    quote: "风嘛轻轻吹，雨嘛微微落。",
    tokenColor: "#795548",
  },
  {
    id: "jennifer",
    name: "珍妮佛",
    gender: "女",
    region: "美国",
    title: "千金小姐",
    quote: "本小姐什么场面没见过？",
    tokenColor: "#3498db",
  },
  {
    id: "shiqiao-guizi",
    name: "石桥贵子",
    gender: "女",
    region: "日本",
    title: "和服少女",
    quote: "请多关照。",
    tokenColor: "#e91e63",
  },
  {
    id: "margaret",
    name: "玛格丽特",
    gender: "女",
    region: "英国",
    title: "贵族",
    quote: "保持优雅，亲爱的。",
    tokenColor: "#1abc9c",
  },
  {
    id: "lin-jiaojiao",
    name: "林娇娇",
    gender: "女",
    region: "香港",
    title: "港姐",
    quote: "做生意嘛，要讲手腕的。",
    tokenColor: "#f39c12",
  },
  {
    id: "jin-kaizi",
    name: "金凯子",
    gender: "男",
    region: "台湾",
    title: "公子哥",
    quote: "钱？那都不是问题。",
    tokenColor: "#d4ac0d",
  },
  {
    id: "andre",
    name: "安德烈",
    gender: "男",
    region: "法国",
    title: "艺术家",
    quote: "生活本身就是艺术。",
    tokenColor: "#2980b9",
  },
  {
    id: "brad",
    name: "白瑞德",
    gender: "男",
    region: "美国",
    title: "商人",
    quote: "没有谈不拢的买卖。",
    tokenColor: "#34495e",
  },
  {
    id: "xiao-danny",
    name: "小丹尼",
    gender: "男",
    region: "台湾",
    title: "少年",
    quote: "看我的！",
    tokenColor: "#27ae60",
  },
  {
    id: "shalong-basi",
    name: "沙隆巴斯",
    gender: "男",
    region: "中东",
    title: "石油大亨",
    quote: "我是沙隆巴斯，有钱的大亨！",
    tokenColor: "#8e44ad",
  },
] as const;

const characterById = new Map(
  CHARACTERS.map((character) => [character.id, character])
);

export function getCharacter(
  id: CharacterId
): CharacterDefinition {
  const character = characterById.get(id);

  if (!character) {
    throw new Error(`Unknown character: ${id}`);
  }

  return character;
}

export function isCharacterId(
  value: string
): value is CharacterId {
  return characterById.has(value as CharacterId);
}

/** 台北地图经典四人组，测试与默认局使用 */
export const DEFAULT_CHARACTER_IDS: readonly CharacterId[] = [
  "sun-xiaomei",
  "qian-furen",
  "atu-bo",
  "shalong-basi",
] as const;
