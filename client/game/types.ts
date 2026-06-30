// 游戏数据类型定义

// 灵根类型
export type SpiritRoot = '金' | '木' | '水' | '火' | '土' | '混沌';

// 境界
export type RealmName = 
  | '凡人' 
  | '练气期' 
  | '筑基期' 
  | '金丹期' 
  | '元婴期' 
  | '化神期' 
  | '炼虚期' 
  | '合体期' 
  | '大乘期' 
  | '渡劫期';

// 境界配置
export interface RealmConfig {
  name: RealmName;
  level: number;
  expRequired: number;
  breakthroughChance: number; // 0-1
  statsMultiplier: number;
  description: string;
}

// 玩家属性
export interface PlayerStats {
  maxHp: number;
  hp: number;
  attack: number;
  defense: number;
  speed: number;
  luck: number;
}

// 功法
export interface Skill {
  id: string;
  name: string;
  description: string;
  type: 'attack' | 'defense' | 'heal' | 'buff';
  power: number;
  cost: number; // 灵力消耗
  realmRequired: number; // 需要的最低境界等级
}

// 装备
export interface Equipment {
  id: string;
  name: string;
  type: 'weapon' | 'armor' | 'accessory';
  rarity: '凡品' | '灵器' | '宝器' | '仙器' | '神器';
  stats: Partial<PlayerStats>;
  description: string;
}

// 丹药
export interface Pill {
  id: string;
  name: string;
  type: 'heal' | 'exp' | 'breakthrough' | 'buff';
  effect: number;
  description: string;
}

// 背包物品
export interface InventoryItem {
  item: Skill | Equipment | Pill;
  quantity: number;
  itemType: 'skill' | 'equipment' | 'pill';
}

// 敌人
export interface Enemy {
  id: string;
  name: string;
  realm: number;
  stats: PlayerStats;
  skills: string[];
  expReward: number;
  lootTable: { itemId: string; chance: number; itemType: 'skill' | 'equipment' | 'pill' }[];
  description: string;
}

// 秘境/副本
export interface SecretRealm {
  id: string;
  name: string;
  description: string;
  realmRequired: number;
  enemies: string[];
  rewards: { itemId: string; chance: number; itemType: 'skill' | 'equipment' | 'pill' }[];
}

// 玩家数据
export interface Player {
  name: string;
  spiritRoot: SpiritRoot;
  realm: number; // 境界索引
  exp: number;
  stats: PlayerStats;
  spiritPower: number; // 灵力
  maxSpiritPower: number;
  skills: string[]; // 已学功法ID
  equippedWeapon: string | null;
  equippedArmor: string | null;
  equippedAccessory: string | null;
  inventory: InventoryItem[];
  gold: number;
  totalKills: number;
  totalExplorations: number;
}

// 战斗状态
export interface CombatState {
  enemy: Enemy;
  enemyHp: number;
  playerHp: number;
  playerSpiritPower: number;
  turn: 'player' | 'enemy';
  log: string[];
  isFinished: boolean;
  result: 'win' | 'lose' | 'flee' | null;
}

// 游戏存档
export interface GameSave {
  player: Player;
  timestamp: number;
}
