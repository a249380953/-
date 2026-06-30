import { RealmConfig, Skill, Equipment, Pill, Enemy, SecretRealm } from './types';

// 境界配置
export const REALMS: RealmConfig[] = [
  { name: '凡人', level: 0, expRequired: 100, breakthroughChance: 1.0, statsMultiplier: 1, description: '尚未踏入修仙之路' },
  { name: '练气期', level: 1, expRequired: 300, breakthroughChance: 0.9, statsMultiplier: 2, description: '初窥仙道，引气入体' },
  { name: '筑基期', level: 2, expRequired: 800, breakthroughChance: 0.7, statsMultiplier: 4, description: '筑就道基，脱胎换骨' },
  { name: '金丹期', level: 3, expRequired: 2000, breakthroughChance: 0.5, statsMultiplier: 8, description: '凝结金丹，法力大增' },
  { name: '元婴期', level: 4, expRequired: 5000, breakthroughChance: 0.35, statsMultiplier: 16, description: '元婴出窍，神通广大' },
  { name: '化神期', level: 5, expRequired: 12000, breakthroughChance: 0.25, statsMultiplier: 32, description: '化神合虚，窥探天道' },
  { name: '炼虚期', level: 6, expRequired: 30000, breakthroughChance: 0.15, statsMultiplier: 64, description: '炼虚合道，超脱凡尘' },
  { name: '合体期', level: 7, expRequired: 80000, breakthroughChance: 0.1, statsMultiplier: 128, description: '合体飞升，近乎仙人' },
  { name: '大乘期', level: 8, expRequired: 200000, breakthroughChance: 0.05, statsMultiplier: 256, description: '大乘圆满，只待天劫' },
  { name: '渡劫期', level: 9, expRequired: 999999, breakthroughChance: 0.01, statsMultiplier: 512, description: '渡劫飞升，成就仙道' },
];

// 功法
export const SKILLS: Skill[] = [
  { id: 's1', name: '基础剑法', description: '入门剑术，简单实用', type: 'attack', power: 15, cost: 5, realmRequired: 0 },
  { id: 's2', name: '灵气护体', description: '以灵气凝聚护盾', type: 'defense', power: 20, cost: 8, realmRequired: 0 },
  { id: 's3', name: '回春术', description: '恢复少量生命', type: 'heal', power: 30, cost: 10, realmRequired: 0 },
  { id: 's4', name: '御剑术', description: '御剑飞行，攻击敌人', type: 'attack', power: 35, cost: 15, realmRequired: 1 },
  { id: 's5', name: '金刚咒', description: '佛门护体神功', type: 'defense', power: 45, cost: 20, realmRequired: 2 },
  { id: 's6', name: '天雷引', description: '引天雷攻击敌人', type: 'attack', power: 80, cost: 35, realmRequired: 3 },
  { id: 's7', name: '九转玄功', description: '上古功法，恢复大量生命', type: 'heal', power: 100, cost: 40, realmRequired: 3 },
  { id: 's8', name: '万剑归宗', description: '万剑齐发，威力无穷', type: 'attack', power: 150, cost: 60, realmRequired: 4 },
  { id: 's9', name: '太极真诀', description: '以柔克刚，化解攻击', type: 'defense', power: 120, cost: 50, realmRequired: 4 },
  { id: 's10', name: '混沌神功', description: '混沌之力，毁天灭地', type: 'attack', power: 300, cost: 100, realmRequired: 6 },
];

// 装备
export const EQUIPMENTS: Equipment[] = [
  // 武器
  { id: 'e1', name: '铁剑', type: 'weapon', rarity: '凡品', stats: { attack: 5 }, description: '普通铁剑' },
  { id: 'e2', name: '青锋剑', type: 'weapon', rarity: '灵器', stats: { attack: 15 }, description: '蕴含灵气的宝剑' },
  { id: 'e3', name: '赤霄剑', type: 'weapon', rarity: '宝器', stats: { attack: 40 }, description: '上古名剑，剑气如虹' },
  { id: 'e4', name: '诛仙剑', type: 'weapon', rarity: '仙器', stats: { attack: 100 }, description: '诛仙四剑之首' },
  { id: 'e5', name: '盘古斧', type: 'weapon', rarity: '神器', stats: { attack: 250 }, description: '开天辟地之神斧' },
  // 防具
  { id: 'e6', name: '布衣', type: 'armor', rarity: '凡品', stats: { defense: 3, maxHp: 20 }, description: '普通布衣' },
  { id: 'e7', name: '灵纹甲', type: 'armor', rarity: '灵器', stats: { defense: 10, maxHp: 50 }, description: '刻有灵纹的护甲' },
  { id: 'e8', name: '玄天甲', type: 'armor', rarity: '宝器', stats: { defense: 30, maxHp: 150 }, description: '玄天宗镇派之宝' },
  { id: 'e9', name: '锁子黄金甲', type: 'armor', rarity: '仙器', stats: { defense: 80, maxHp: 400 }, description: '刀枪不入的仙甲' },
  // 饰品
  { id: 'e10', name: '灵石戒指', type: 'accessory', rarity: '灵器', stats: { luck: 5 }, description: '增加运气的戒指' },
  { id: 'e11', name: '风灵珠', type: 'accessory', rarity: '宝器', stats: { speed: 20 }, description: '增加速度的宝珠' },
  { id: 'e12', name: '龙魂玉佩', type: 'accessory', rarity: '仙器', stats: { attack: 30, defense: 30, maxHp: 200 }, description: '蕴含龙魂的玉佩' },
];

// 丹药
export const PILLS: Pill[] = [
  { id: 'p1', name: '回春丹', type: 'heal', effect: 50, description: '恢复50点生命' },
  { id: 'p2', name: '聚灵丹', type: 'exp', effect: 50, description: '获得50点修为' },
  { id: 'p3', name: '筑基丹', type: 'breakthrough', effect: 0.2, description: '突破成功率+20%' },
  { id: 'p4', name: '大还丹', type: 'heal', effect: 200, description: '恢复200点生命' },
  { id: 'p5', name: '金丹', type: 'exp', effect: 200, description: '获得200点修为' },
  { id: 'p6', name: '渡劫丹', type: 'breakthrough', effect: 0.5, description: '突破成功率+50%' },
  { id: 'p7', name: '九转金丹', type: 'exp', effect: 1000, description: '获得1000点修为' },
];

// 敌人
export const ENEMIES: Enemy[] = [
  {
    id: 'en1', name: '野狼', realm: 0,
    stats: { maxHp: 50, hp: 50, attack: 8, defense: 3, speed: 5, luck: 1 },
    skills: ['s1'], expReward: 20,
    lootTable: [{ itemId: 'p1', chance: 0.3, itemType: 'pill' }, { itemId: 'e1', chance: 0.1, itemType: 'equipment' }],
    description: '山中的野狼'
  },
  {
    id: 'en2', name: '山贼', realm: 0,
    stats: { maxHp: 80, hp: 80, attack: 12, defense: 5, speed: 6, luck: 2 },
    skills: ['s1'], expReward: 35,
    lootTable: [{ itemId: 'p2', chance: 0.3, itemType: 'pill' }, { itemId: 'e1', chance: 0.15, itemType: 'equipment' }],
    description: '拦路抢劫的山贼'
  },
  {
    id: 'en3', name: '妖狐', realm: 1,
    stats: { maxHp: 200, hp: 200, attack: 25, defense: 10, speed: 15, luck: 5 },
    skills: ['s1', 's3'], expReward: 80,
    lootTable: [{ itemId: 'p2', chance: 0.4, itemType: 'pill' }, { itemId: 'e2', chance: 0.1, itemType: 'equipment' }, { itemId: 's4', chance: 0.05, itemType: 'skill' }],
    description: '修炼成精的妖狐'
  },
  {
    id: 'en4', name: '黑风怪', realm: 2,
    stats: { maxHp: 500, hp: 500, attack: 50, defense: 25, speed: 12, luck: 3 },
    skills: ['s1', 's2'], expReward: 200,
    lootTable: [{ itemId: 'p5', chance: 0.3, itemType: 'pill' }, { itemId: 'e3', chance: 0.08, itemType: 'equipment' }],
    description: '黑风山的妖怪'
  },
  {
    id: 'en5', name: '蛟龙', realm: 3,
    stats: { maxHp: 1500, hp: 1500, attack: 120, defense: 60, speed: 25, luck: 8 },
    skills: ['s4', 's6'], expReward: 600,
    lootTable: [{ itemId: 'p5', chance: 0.4, itemType: 'pill' }, { itemId: 'e4', chance: 0.03, itemType: 'equipment' }, { itemId: 's8', chance: 0.02, itemType: 'skill' }],
    description: '千年蛟龙，兴风作浪'
  },
  {
    id: 'en6', name: '天魔', realm: 4,
    stats: { maxHp: 5000, hp: 5000, attack: 300, defense: 150, speed: 40, luck: 15 },
    skills: ['s6', 's8'], expReward: 2000,
    lootTable: [{ itemId: 'p7', chance: 0.2, itemType: 'pill' }, { itemId: 'e5', chance: 0.01, itemType: 'equipment' }, { itemId: 's10', chance: 0.01, itemType: 'skill' }],
    description: '域外天魔，危害苍生'
  },
];

// 秘境
export const SECRET_REALMS: SecretRealm[] = [
  {
    id: 'sr1', name: '落霞山', description: '初修者历练之地', realmRequired: 0,
    enemies: ['en1', 'en2'],
    rewards: [{ itemId: 'p1', chance: 0.5, itemType: 'pill' }, { itemId: 'p2', chance: 0.4, itemType: 'pill' }, { itemId: 'e1', chance: 0.2, itemType: 'equipment' }]
  },
  {
    id: 'sr2', name: '迷雾森林', description: '妖气弥漫的森林', realmRequired: 1,
    enemies: ['en2', 'en3'],
    rewards: [{ itemId: 'p2', chance: 0.5, itemType: 'pill' }, { itemId: 'e2', chance: 0.15, itemType: 'equipment' }, { itemId: 's4', chance: 0.05, itemType: 'skill' }]
  },
  {
    id: 'sr3', name: '黑风洞', description: '妖怪巢穴', realmRequired: 2,
    enemies: ['en3', 'en4'],
    rewards: [{ itemId: 'p5', chance: 0.4, itemType: 'pill' }, { itemId: 'e3', chance: 0.1, itemType: 'equipment' }, { itemId: 's5', chance: 0.05, itemType: 'skill' }]
  },
  {
    id: 'sr4', name: '龙渊', description: '蛟龙栖息之地', realmRequired: 3,
    enemies: ['en4', 'en5'],
    rewards: [{ itemId: 'p5', chance: 0.5, itemType: 'pill' }, { itemId: 'e4', chance: 0.05, itemType: 'equipment' }, { itemId: 's8', chance: 0.03, itemType: 'skill' }]
  },
  {
    id: 'sr5', name: '天魔域', description: '域外天魔的领地', realmRequired: 5,
    enemies: ['en5', 'en6'],
    rewards: [{ itemId: 'p7', chance: 0.3, itemType: 'pill' }, { itemId: 'e5', chance: 0.02, itemType: 'equipment' }, { itemId: 's10', chance: 0.02, itemType: 'skill' }]
  },
];

// 根据物品ID获取物品
export function getItemById(id: string, type: 'skill' | 'equipment' | 'pill'): Skill | Equipment | Pill | undefined {
  switch (type) {
    case 'skill': return SKILLS.find(s => s.id === id);
    case 'equipment': return EQUIPMENTS.find(e => e.id === id);
    case 'pill': return PILLS.find(p => p.id === id);
  }
}

// 根据境界获取可用敌人
export function getEnemiesByRealm(realm: number): Enemy[] {
  return ENEMIES.filter(e => e.realm <= realm);
}

// 根据境界获取可用秘境
export function getSecretRealmsByRealm(realm: number): SecretRealm[] {
  return SECRET_REALMS.filter(sr => sr.realmRequired <= realm);
}

// 根据境界获取可学功法
export function getSkillsByRealm(realm: number): Skill[] {
  return SKILLS.filter(s => s.realmRequired <= realm);
}
