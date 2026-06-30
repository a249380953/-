import { Player, PlayerStats, CombatState, Enemy, InventoryItem, SpiritRoot } from './types';
import { REALMS, SKILLS, ENEMIES, SECRET_REALMS, getItemById } from './data';

// 创建新角色
export function createPlayer(name: string, spiritRoot: SpiritRoot): Player {
  const baseStats: PlayerStats = {
    maxHp: 100,
    hp: 100,
    attack: 10,
    defense: 5,
    speed: 10,
    luck: 5,
  };

  // 灵根加成
  const rootBonus: Record<SpiritRoot, Partial<PlayerStats>> = {
    '金': { attack: 5, defense: 3 },
    '木': { maxHp: 30, hp: 30 },
    '水': { speed: 5, luck: 3 },
    '火': { attack: 8 },
    '土': { defense: 5, maxHp: 20, hp: 20 },
    '混沌': { attack: 3, defense: 3, maxHp: 15, hp: 15, speed: 2, luck: 2 },
  };

  const bonus = rootBonus[spiritRoot];
  const stats: PlayerStats = {
    maxHp: baseStats.maxHp + (bonus.maxHp || 0),
    hp: baseStats.hp + (bonus.hp || 0),
    attack: baseStats.attack + (bonus.attack || 0),
    defense: baseStats.defense + (bonus.defense || 0),
    speed: baseStats.speed + (bonus.speed || 0),
    luck: baseStats.luck + (bonus.luck || 0),
  };

  return {
    name,
    spiritRoot,
    realm: 0,
    exp: 0,
    stats,
    spiritPower: 50,
    maxSpiritPower: 50,
    skills: ['s1', 's2', 's3'], // 初始功法
    equippedWeapon: null,
    equippedArmor: null,
    equippedAccessory: null,
    inventory: [
      { item: getItemById('p1', 'pill')!, quantity: 5, itemType: 'pill' },
      { item: getItemById('p2', 'pill')!, quantity: 3, itemType: 'pill' },
    ],
    gold: 100,
    totalKills: 0,
    totalExplorations: 0,
  };
}

// 修炼获取经验
export function cultivate(player: Player): { player: Player; expGained: number; message: string } {
  const realmConfig = REALMS[player.realm];
  const baseExp = 10 + player.realm * 5;
  const luckBonus = 1 + player.stats.luck * 0.01;
  const expGained = Math.floor(baseExp * luckBonus * (0.8 + Math.random() * 0.4));

  const spiritPowerGain = Math.floor(5 + player.realm * 2);

  return {
    player: {
      ...player,
      exp: player.exp + expGained,
      spiritPower: Math.min(player.maxSpiritPower, player.spiritPower + spiritPowerGain),
    },
    expGained,
    message: `静心修炼，获得 ${expGained} 点修为`,
  };
}

// 尝试突破
export function tryBreakthrough(player: Player, bonusChance: number = 0): { player: Player; success: boolean; message: string } {
  if (player.realm >= REALMS.length - 1) {
    return { player, success: false, message: '已达最高境界' };
  }

  const currentRealm = REALMS[player.realm];
  const nextRealm = REALMS[player.realm + 1];

  if (player.exp < currentRealm.expRequired) {
    return { player, success: false, message: `修为不足，需要 ${currentRealm.expRequired} 点修为` };
  }

  const chance = currentRealm.breakthroughChance + bonusChance;
  const roll = Math.random();

  if (roll < chance) {
    // 突破成功
    const newRealm = player.realm + 1;
    const multiplier = nextRealm.statsMultiplier / currentRealm.statsMultiplier;
    
    const newStats: PlayerStats = {
      maxHp: Math.floor(player.stats.maxHp * multiplier),
      hp: Math.floor(player.stats.hp * multiplier),
      attack: Math.floor(player.stats.attack * multiplier),
      defense: Math.floor(player.stats.defense * multiplier),
      speed: Math.floor(player.stats.speed * (1 + (newRealm - player.realm) * 0.2)),
      luck: player.stats.luck + 2,
    };

    return {
      player: {
        ...player,
        realm: newRealm,
        exp: 0,
        stats: newStats,
        maxSpiritPower: player.maxSpiritPower * 2,
        spiritPower: player.maxSpiritPower * 2,
      },
      success: true,
      message: `突破成功！晋升为【${nextRealm.name}】！`,
    };
  } else {
    // 突破失败
    const expLoss = Math.floor(player.exp * 0.1);
    return {
      player: { ...player, exp: player.exp - expLoss },
      success: false,
      message: `突破失败！损失 ${expLoss} 点修为。成功率: ${Math.floor(chance * 100)}%`,
    };
  }
}

// 开始战斗
export function startCombat(player: Player, enemyId: string): CombatState | null {
  const enemy = ENEMIES.find(e => e.id === enemyId);
  if (!enemy) return null;

  return {
    enemy: { ...enemy },
    enemyHp: enemy.stats.maxHp,
    playerHp: player.stats.hp,
    playerSpiritPower: player.spiritPower,
    turn: 'player',
    log: [`遭遇【${enemy.name}】！${enemy.description}`],
    isFinished: false,
    result: null,
  };
}

// 战斗 - 玩家行动
export function playerAction(
  combat: CombatState, 
  player: Player, 
  action: 'attack' | 'skill' | 'pill' | 'flee',
  skillId?: string,
  pillId?: string
): { combat: CombatState; player: Player; message: string } {
  if (combat.isFinished) return { combat, player, message: '战斗已结束' };

  let newCombat = { ...combat, log: [...combat.log] };
  let newPlayer = { ...player, stats: { ...player.stats } };

  switch (action) {
    case 'attack': {
      const damage = calculateDamage(player.stats.attack, combat.enemy.stats.defense);
      newCombat.enemyHp -= damage;
      newCombat.log.push(`你发动攻击，造成 ${damage} 点伤害`);
      break;
    }
    case 'skill': {
      if (!skillId) return { combat, player, message: '未选择功法' };
      const skill = SKILLS.find(s => s.id === skillId);
      if (!skill) return { combat, player, message: '功法不存在' };
      if (newCombat.playerSpiritPower < skill.cost) {
        return { combat, player, message: '灵力不足' };
      }

      newCombat.playerSpiritPower -= skill.cost;

      if (skill.type === 'attack') {
        const damage = Math.floor(skill.power * (1 + player.stats.attack * 0.01));
        newCombat.enemyHp -= damage;
        newCombat.log.push(`使用【${skill.name}】，造成 ${damage} 点伤害`);
      } else if (skill.type === 'heal') {
        const heal = skill.power;
        newCombat.playerHp = Math.min(newPlayer.stats.maxHp, newCombat.playerHp + heal);
        newCombat.log.push(`使用【${skill.name}】，恢复 ${heal} 点生命`);
      } else if (skill.type === 'defense') {
        newPlayer.stats.defense += Math.floor(skill.power * 0.1);
        newCombat.log.push(`使用【${skill.name}】，防御提升`);
      }
      break;
    }
    case 'pill': {
      if (!pillId) return { combat, player, message: '未选择丹药' };
      const pillItem = newPlayer.inventory.find(i => i.itemType === 'pill' && i.item.id === pillId);
      if (!pillItem || pillItem.quantity <= 0) {
        return { combat, player, message: '没有该丹药' };
      }

      const pill = pillItem.item as any;
      if (pill.type === 'heal') {
        newCombat.playerHp = Math.min(newPlayer.stats.maxHp, newCombat.playerHp + pill.effect);
        newCombat.log.push(`服用【${pill.name}】，恢复 ${pill.effect} 点生命`);
      }

      // 减少丹药数量
      newPlayer.inventory = newPlayer.inventory.map(i => 
        i.item.id === pillId && i.itemType === 'pill' 
          ? { ...i, quantity: i.quantity - 1 }
          : i
      ).filter(i => i.quantity > 0);
      break;
    }
    case 'flee': {
      const fleeChance = 0.3 + player.stats.speed * 0.01;
      if (Math.random() < fleeChance) {
        newCombat.isFinished = true;
        newCombat.result = 'flee';
        newCombat.log.push('成功逃离战斗');
        return { combat: newCombat, player: newPlayer, message: '成功逃离' };
      } else {
        newCombat.log.push('逃跑失败！');
      }
      break;
    }
  }

  // 检查敌人是否死亡
  if (newCombat.enemyHp <= 0) {
    newCombat.isFinished = true;
    newCombat.result = 'win';
    newCombat.log.push(`击败【${newCombat.enemy.name}】！`);
    
    // 获得奖励
    const expReward = newCombat.enemy.expReward;
    newPlayer.exp += expReward;
    newPlayer.totalKills += 1;
    newCombat.log.push(`获得 ${expReward} 点修为`);

    // 掉落物品
    for (const loot of newCombat.enemy.lootTable) {
      if (Math.random() < loot.chance) {
        const item = getItemById(loot.itemId, loot.itemType);
        if (item) {
          const existingItem = newPlayer.inventory.find(i => i.item.id === loot.itemId && i.itemType === loot.itemType);
          if (existingItem) {
            newPlayer.inventory = newPlayer.inventory.map(i =>
              i.item.id === loot.itemId && i.itemType === loot.itemType
                ? { ...i, quantity: i.quantity + 1 }
                : i
            );
          } else {
            newPlayer.inventory = [...newPlayer.inventory, { item, quantity: 1, itemType: loot.itemType }];
          }
          newCombat.log.push(`获得【${item.name}】！`);
        }
      }
    }

    return { combat: newCombat, player: newPlayer, message: '战斗胜利' };
  }

  // 敌人行动
  newCombat = enemyTurn(newCombat, newPlayer);

  // 检查玩家是否死亡
  if (newCombat.playerHp <= 0) {
    newCombat.isFinished = true;
    newCombat.result = 'lose';
    newCombat.log.push('你被击败了...');
    newPlayer.stats.hp = Math.floor(newPlayer.stats.maxHp * 0.1); // 复活保留10%生命
  } else {
    newPlayer.stats.hp = newCombat.playerHp;
  }

  newPlayer.spiritPower = newCombat.playerSpiritPower;

  return { combat: newCombat, player: newPlayer, message: '' };
}

// 敌人回合
function enemyTurn(combat: CombatState, player: Player): CombatState {
  const newCombat = { ...combat, log: [...combat.log] };
  const enemy = combat.enemy;

  // 敌人使用技能或普攻
  const useSkill = enemy.skills.length > 0 && Math.random() > 0.5;
  
  if (useSkill) {
    const skillId = enemy.skills[Math.floor(Math.random() * enemy.skills.length)];
    const skill = SKILLS.find(s => s.id === skillId);
    if (skill && skill.type === 'attack') {
      const damage = Math.floor(skill.power * (1 + enemy.stats.attack * 0.01));
      const actualDamage = Math.max(1, damage - Math.floor(player.stats.defense * 0.3));
      newCombat.playerHp -= actualDamage;
      newCombat.log.push(`【${enemy.name}】使用【${skill.name}】，造成 ${actualDamage} 点伤害`);
    } else {
      const damage = calculateDamage(enemy.stats.attack, player.stats.defense);
      newCombat.playerHp -= damage;
      newCombat.log.push(`【${enemy.name}】发动攻击，造成 ${damage} 点伤害`);
    }
  } else {
    const damage = calculateDamage(enemy.stats.attack, player.stats.defense);
    newCombat.playerHp -= damage;
    newCombat.log.push(`【${enemy.name}】发动攻击，造成 ${damage} 点伤害`);
  }

  return newCombat;
}

// 计算伤害
function calculateDamage(attack: number, defense: number): number {
  const baseDamage = attack * 2;
  const reduction = defense * 0.5;
  const variance = 0.8 + Math.random() * 0.4;
  return Math.max(1, Math.floor((baseDamage - reduction) * variance));
}

// 探索秘境
export function exploreRealm(player: Player, realmId: string): { player: Player; enemyId?: string; message: string; loot?: InventoryItem } {
  const newPlayer = { ...player, totalExplorations: player.totalExplorations + 1 };
  
  // 随机事件
  const eventRoll = Math.random();
  const realmData = SECRET_REALMS.find(r => r.id === realmId);
  
  if (eventRoll < 0.5) {
    // 遭遇敌人
    if (realmData && realmData.enemies.length > 0) {
      const enemyId = realmData.enemies[Math.floor(Math.random() * realmData.enemies.length)];
      return { player: newPlayer, enemyId, message: '探索中遭遇了敌人！' };
    }
  } else if (eventRoll < 0.8) {
    // 发现宝物
    if (realmData) {
      for (const reward of realmData.rewards) {
        if (Math.random() < reward.chance) {
          const item = getItemById(reward.itemId, reward.itemType);
          if (item) {
            const existingItem = newPlayer.inventory.find(i => i.item.id === reward.itemId && i.itemType === reward.itemType);
            if (existingItem) {
              newPlayer.inventory = newPlayer.inventory.map(i =>
                i.item.id === reward.itemId && i.itemType === reward.itemType
                  ? { ...i, quantity: i.quantity + 1 }
                  : i
              );
            } else {
              newPlayer.inventory = [...newPlayer.inventory, { item, quantity: 1, itemType: reward.itemType }];
            }
            return { player: newPlayer, message: `发现了【${item.name}】！`, loot: { item, quantity: 1, itemType: reward.itemType } };
          }
        }
      }
    }
  }

  // 无事发生
  const expGain = 5 + player.realm * 3;
  newPlayer.exp += expGain;
  return { player: newPlayer, message: `探索了一番，获得 ${expGain} 点修为` };
}

// 使用丹药（非战斗）
export function usePill(player: Player, pillId: string): { player: Player; message: string } {
  const pillItem = player.inventory.find(i => i.itemType === 'pill' && i.item.id === pillId);
  if (!pillItem || pillItem.quantity <= 0) {
    return { player, message: '没有该丹药' };
  }

  const pill = pillItem.item as any;
  let newPlayer = { ...player, stats: { ...player.stats } };

  switch (pill.type) {
    case 'heal':
      newPlayer.stats.hp = Math.min(newPlayer.stats.maxHp, newPlayer.stats.hp + pill.effect);
      break;
    case 'exp':
      newPlayer.exp += pill.effect;
      break;
    case 'breakthrough':
      // 突破丹药效果在突破时使用
      break;
  }

  // 减少数量
  newPlayer.inventory = newPlayer.inventory.map(i =>
    i.item.id === pillId && i.itemType === 'pill'
      ? { ...i, quantity: i.quantity - 1 }
      : i
  ).filter(i => i.quantity > 0);

  return { player: newPlayer, message: `使用了【${pill.name}】` };
}

// 装备物品
export function equipItem(player: Player, equipmentId: string): { player: Player; message: string } {
  const equipItem = player.inventory.find(i => i.itemType === 'equipment' && i.item.id === equipmentId);
  if (!equipItem) {
    return { player, message: '没有该装备' };
  }

  const equipment = equipItem.item as any;
  let newPlayer = { ...player, stats: { ...player.stats } };

  // 卸下旧装备
  const oldEquipId = equipment.type === 'weapon' ? player.equippedWeapon 
    : equipment.type === 'armor' ? player.equippedArmor 
    : player.equippedAccessory;

  if (oldEquipId) {
    const oldEquip = player.inventory.find(i => i.item.id === oldEquipId && i.itemType === 'equipment');
    if (oldEquip) {
      const oldStats = (oldEquip.item as any).stats;
      if (oldStats.attack) newPlayer.stats.attack -= oldStats.attack;
      if (oldStats.defense) newPlayer.stats.defense -= oldStats.defense;
      if (oldStats.maxHp) {
        newPlayer.stats.maxHp -= oldStats.maxHp;
        newPlayer.stats.hp = Math.min(newPlayer.stats.hp, newPlayer.stats.maxHp);
      }
      if (oldStats.speed) newPlayer.stats.speed -= oldStats.speed;
      if (oldStats.luck) newPlayer.stats.luck -= oldStats.luck;
    }
  }

  // 装备新装备
  const newStats = equipment.stats;
  if (newStats.attack) newPlayer.stats.attack += newStats.attack;
  if (newStats.defense) newPlayer.stats.defense += newStats.defense;
  if (newStats.maxHp) {
    newPlayer.stats.maxHp += newStats.maxHp;
    newPlayer.stats.hp += newStats.maxHp;
  }
  if (newStats.speed) newPlayer.stats.speed += newStats.speed;
  if (newStats.luck) newPlayer.stats.luck += newStats.luck;

  if (equipment.type === 'weapon') newPlayer.equippedWeapon = equipmentId;
  else if (equipment.type === 'armor') newPlayer.equippedArmor = equipmentId;
  else newPlayer.equippedAccessory = equipmentId;

  return { player: newPlayer, message: `装备了【${equipment.name}】` };
}

// 学习功法
export function learnSkill(player: Player, skillId: string): { player: Player; message: string } {
  if (player.skills.includes(skillId)) {
    return { player, message: '已学会该功法' };
  }

  const skill = SKILLS.find(s => s.id === skillId);
  if (!skill) {
    return { player, message: '功法不存在' };
  }

  if (REALMS[player.realm].level < skill.realmRequired) {
    return { player, message: `境界不足，需要${REALMS[skill.realmRequired].name}` };
  }

  const skillItem = player.inventory.find(i => i.itemType === 'skill' && i.item.id === skillId);
  if (!skillItem || skillItem.quantity <= 0) {
    return { player, message: '没有功法秘籍' };
  }

  let newPlayer = {
    ...player,
    skills: [...player.skills, skillId],
    inventory: player.inventory.map(i =>
      i.item.id === skillId && i.itemType === 'skill'
        ? { ...i, quantity: i.quantity - 1 }
        : i
    ).filter(i => i.quantity > 0),
  };

  return { player: newPlayer, message: `学会了【${skill.name}】！` };
}
