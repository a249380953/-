import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert, Dimensions, ActivityIndicator, StyleSheet } from 'react-native';
import { Screen } from '@/components/Screen';
import { useGame } from '@/game/useGame';
import { REALMS, SKILLS, getSecretRealmsByRealm } from '@/game/data';
import { SpiritRoot } from '@/game/types';
import { FontAwesome6 } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

// 水墨仙侠风格配色
const COLORS = {
  bg: '#1a1a2e',
  bgLight: '#16213e',
  card: '#0f3460',
  gold: '#c9a96e',
  goldLight: '#e8d5a3',
  red: '#8b0000',
  redLight: '#c41e3a',
  text: '#e8e8e8',
  textMuted: '#8b8b8b',
  green: '#2d5a27',
  greenLight: '#4a7c59',
  purple: '#4a1a6b',
  purpleLight: '#7b2cbf',
};

export default function GameScreen() {
  const game = useGame();

  if (game.isLoading) {
    return (
      <Screen>
        <View style={s.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.gold} />
          <Text style={[s.text, { marginTop: 16 }]}>加载中...</Text>
        </View>
      </Screen>
    );
  }

  // 标题画面
  if (game.screen === 'title') {
    return (
      <Screen>
        <View style={s.titleContainer}>
          <Text style={s.title}>仙途</Text>
          <Text style={s.subtitle}>修仙问道·逆天改命</Text>
          
          <View style={s.titleButtons}>
            {game.hasSaveFile && (
              <TouchableOpacity style={s.primaryButton} onPress={game.continueGame}>
                <Text style={s.primaryButtonText}>继续修仙</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity 
              style={[s.primaryButton, s.secondaryButton]} 
              onPress={() => game.setScreen('create')}
            >
              <Text style={s.primaryButtonText}>踏入仙途</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Screen>
    );
  }

  // 创建角色
  if (game.screen === 'create') {
    return <CreateCharacterScreen game={game} />;
  }

  // 战斗画面
  if (game.screen === 'combat' && game.combat) {
    return <CombatScreen game={game} />;
  }

  // 主界面
  return (
    <Screen>
      <View style={s.container}>
        {/* 顶部状态栏 */}
        <PlayerHeader player={game.player!} />
        
        {/* 消息提示 */}
        {game.message ? (
          <View style={s.messageBox}>
            <Text style={s.messageText}>{game.message}</Text>
          </View>
        ) : null}

        {/* 功能按钮 */}
        <View style={s.mainActions}>
          <ActionButton 
            icon="sun" 
            label="修炼" 
            color={COLORS.gold}
            onPress={() => game.setScreen('cultivate')} 
          />
          <ActionButton 
            icon="bolt" 
            label="突破" 
            color={COLORS.purpleLight}
            onPress={() => game.doBreakthrough()} 
          />
          <ActionButton 
            icon="map" 
            label="探索" 
            color={COLORS.greenLight}
            onPress={() => game.setScreen('explore')} 
          />
          <ActionButton 
            icon="bag" 
            label="背包" 
            color={COLORS.redLight}
            onPress={() => game.setScreen('inventory')} 
          />
        </View>

        {/* 快捷操作 */}
        <View style={s.quickActions}>
          <TouchableOpacity style={s.quickButton} onPress={game.doCultivate}>
            <FontAwesome6 name="hands-praying" size={16} color={COLORS.gold} />
            <Text style={s.quickButtonText}>打坐 (+修为)</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={s.quickButton} 
            onPress={() => game.setScreen('skills')}
          >
            <FontAwesome6 name="book" size={16} color={COLORS.purpleLight} />
            <Text style={s.quickButtonText}>功法</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={s.quickButton} 
            onPress={() => {
              Alert.alert('删除存档', '确定要删除存档吗？此操作不可恢复！', [
                { text: '取消', style: 'cancel' },
                { text: '确定', style: 'destructive', onPress: game.doDeleteSave },
              ]);
            }}
          >
            <FontAwesome6 name="trash" size={16} color={COLORS.redLight} />
            <Text style={s.quickButtonText}>重置</Text>
          </TouchableOpacity>
        </View>

        {/* 子页面 */}
        {game.screen === 'cultivate' && <CultivatePanel game={game} />}
        {game.screen === 'explore' && <ExplorePanel game={game} />}
        {game.screen === 'inventory' && <InventoryPanel game={game} />}
        {game.screen === 'skills' && <SkillsPanel game={game} />}
      </View>
    </Screen>
  );
}

// 玩家头部信息
function PlayerHeader({ player }: { player: any }) {
  const realm = REALMS[player.realm];
  const expPercent = (player.exp / realm.expRequired) * 100;
  const hpPercent = (player.stats.hp / player.stats.maxHp) * 100;
  const spPercent = (player.spiritPower / player.maxSpiritPower) * 100;

  return (
    <View style={s.header}>
      <View style={s.headerTop}>
        <View>
          <Text style={s.playerName}>{player.name}</Text>
          <Text style={s.realmText}>{realm.name}</Text>
        </View>
        <View style={s.headerRight}>
          <Text style={s.goldText}>
            <FontAwesome6 name="coins" size={12} color={COLORS.gold} /> {player.gold}
          </Text>
          <Text style={s.spiritRootText}>{player.spiritRoot}灵根</Text>
        </View>
      </View>
      
      {/* 经验条 */}
      <View style={s.barContainer}>
        <Text style={s.barLabel}>修为</Text>
        <View style={s.bar}>
          <View style={[s.barFill, { width: `${Math.min(expPercent, 100)}%`, backgroundColor: COLORS.gold }]} />
        </View>
        <Text style={s.barValue}>{player.exp}/{realm.expRequired}</Text>
      </View>

      {/* 生命条 */}
      <View style={s.barContainer}>
        <Text style={s.barLabel}>气血</Text>
        <View style={s.bar}>
          <View style={[s.barFill, { width: `${hpPercent}%`, backgroundColor: COLORS.redLight }]} />
        </View>
        <Text style={s.barValue}>{player.stats.hp}/{player.stats.maxHp}</Text>
      </View>

      {/* 灵力条 */}
      <View style={s.barContainer}>
        <Text style={s.barLabel}>灵力</Text>
        <View style={s.bar}>
          <View style={[s.barFill, { width: `${spPercent}%`, backgroundColor: COLORS.purpleLight }]} />
        </View>
        <Text style={s.barValue}>{player.spiritPower}/{player.maxSpiritPower}</Text>
      </View>
    </View>
  );
}

// 创建角色界面
function CreateCharacterScreen({ game }: { game: any }) {
  const [name, setName] = useState('');
  const [selectedRoot, setSelectedRoot] = useState<SpiritRoot>('金');

  const spiritRoots: { root: SpiritRoot; desc: string; bonus: string }[] = [
    { root: '金', desc: '主杀伐', bonus: '攻击+5 防御+3' },
    { root: '木', desc: '主生机', bonus: '生命+30' },
    { root: '水', desc: '主灵动', bonus: '速度+5 运气+3' },
    { root: '火', desc: '主爆裂', bonus: '攻击+8' },
    { root: '土', desc: '主厚重', bonus: '防御+5 生命+20' },
    { root: '混沌', desc: '五行合一', bonus: '全属性提升' },
  ];

  return (
    <Screen>
      <ScrollView style={s.createContainer}>
        <Text style={s.createTitle}>创建角色</Text>
        
        <Text style={s.inputLabel}>道号</Text>
        <TextInput
          style={s.nameInput}
          value={name}
          onChangeText={setName}
          placeholder="输入你的道号"
          placeholderTextColor={COLORS.textMuted}
          maxLength={8}
        />

        <Text style={s.inputLabel}>选择灵根</Text>
        <View style={s.rootGrid}>
          {spiritRoots.map(({ root, desc, bonus }) => (
            <TouchableOpacity
              key={root}
              style={[s.rootCard, selectedRoot === root && s.rootCardSelected]}
              onPress={() => setSelectedRoot(root)}
            >
              <Text style={[s.rootName, selectedRoot === root && s.rootNameSelected]}>{root}</Text>
              <Text style={s.rootDesc}>{desc}</Text>
              <Text style={s.rootBonus}>{bonus}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[s.primaryButton, !name && s.disabledButton]}
          onPress={() => name && game.startNewGame(name, selectedRoot)}
          disabled={!name}
        >
          <Text style={s.primaryButtonText}>踏入仙途</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.backButton}
          onPress={() => game.setScreen('title')}
        >
          <Text style={s.backButtonText}>返回</Text>
        </TouchableOpacity>
      </ScrollView>
    </Screen>
  );
}

// 修炼面板
function CultivatePanel({ game }: { game: any }) {
  const player = game.player!;
  const realm = REALMS[player.realm];
  const nextRealm = player.realm < REALMS.length - 1 ? REALMS[player.realm + 1] : null;

  return (
    <View style={s.panel}>
      <Text style={s.panelTitle}>修炼</Text>
      
      <View style={s.cultivateInfo}>
        <Text style={s.cultivateRealm}>当前境界：{realm.name}</Text>
        <Text style={s.cultivateDesc}>{realm.description}</Text>
        {nextRealm && (
          <>
            <Text style={s.nextRealm}>下一境界：{nextRealm.name}</Text>
            <Text style={s.breakthroughChance}>
              突破成功率：{Math.floor((realm.breakthroughChance + game.breakthroughBonus) * 100)}%
            </Text>
          </>
        )}
      </View>

      <View style={s.cultivateButtons}>
        <TouchableOpacity style={s.cultivateButton} onPress={game.doCultivate}>
          <FontAwesome6 name="yin-yang" size={24} color={COLORS.gold} />
          <Text style={s.cultivateButtonText}>打坐修炼</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[s.cultivateButton, s.breakthroughButton]} 
          onPress={game.doBreakthrough}
        >
          <FontAwesome6 name="bolt" size={24} color={COLORS.purpleLight} />
          <Text style={s.cultivateButtonText}>尝试突破</Text>
        </TouchableOpacity>
      </View>

      {game.breakthroughBonus > 0 && (
        <Text style={s.bonusText}>突破加成：+{Math.floor(game.breakthroughBonus * 100)}%</Text>
      )}

      <TouchableOpacity style={s.backLink} onPress={() => game.setScreen('main')}>
        <Text style={s.backLinkText}>返回</Text>
      </TouchableOpacity>
    </View>
  );
}

// 探索面板
function ExplorePanel({ game }: { game: any }) {
  const realms = getSecretRealmsByRealm(game.player!.realm);

  return (
    <View style={s.panel}>
      <Text style={s.panelTitle}>秘境探索</Text>
      
      <ScrollView style={s.realmList}>
        {realms.map((realm) => (
          <TouchableOpacity
            key={realm.id}
            style={s.realmCard}
            onPress={() => game.doExplore(realm.id)}
          >
            <View style={s.realmCardHeader}>
              <Text style={s.realmCardName}>{realm.name}</Text>
              <Text style={s.realmCardReq}>
                需要：{REALMS[realm.realmRequired].name}
              </Text>
            </View>
            <Text style={s.realmCardDesc}>{realm.description}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity style={s.backLink} onPress={() => game.setScreen('main')}>
        <Text style={s.backLinkText}>返回</Text>
      </TouchableOpacity>
    </View>
  );
}

// 背包面板
function InventoryPanel({ game }: { game: any }) {
  const player = game.player!;
  const [tab, setTab] = useState<'pill' | 'equipment' | 'skill'>('pill');

  const items = player.inventory.filter((i: any) => i.itemType === tab);

  return (
    <View style={s.panel}>
      <Text style={s.panelTitle}>背包</Text>

      {/* 装备栏 */}
      <View style={s.equipSlots}>
        <View style={s.equipSlot}>
          <Text style={s.equipSlotLabel}>武器</Text>
          <Text style={s.equipSlotValue}>
            {player.equippedWeapon ? '已装备' : '无'}
          </Text>
        </View>
        <View style={s.equipSlot}>
          <Text style={s.equipSlotLabel}>防具</Text>
          <Text style={s.equipSlotValue}>
            {player.equippedArmor ? '已装备' : '无'}
          </Text>
        </View>
        <View style={s.equipSlot}>
          <Text style={s.equipSlotLabel}>饰品</Text>
          <Text style={s.equipSlotValue}>
            {player.equippedAccessory ? '已装备' : '无'}
          </Text>
        </View>
      </View>

      {/* Tab 切换 */}
      <View style={s.tabBar}>
        <TouchableOpacity style={[s.tab, tab === 'pill' && s.tabActive]} onPress={() => setTab('pill')}>
          <Text style={[s.tabText, tab === 'pill' && s.tabTextActive]}>丹药</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.tab, tab === 'equipment' && s.tabActive]} onPress={() => setTab('equipment')}>
          <Text style={[s.tabText, tab === 'equipment' && s.tabTextActive]}>装备</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.tab, tab === 'skill' && s.tabActive]} onPress={() => setTab('skill')}>
          <Text style={[s.tabText, tab === 'skill' && s.tabTextActive]}>功法</Text>
        </TouchableOpacity>
      </View>

      {/* 物品列表 */}
      <ScrollView style={s.itemList}>
        {items.length === 0 ? (
          <Text style={s.emptyText}>空空如也</Text>
        ) : (
          items.map((item: any, index: number) => (
            <View key={index} style={s.itemCard}>
              <View style={s.itemInfo}>
                <Text style={s.itemName}>{item.item.name}</Text>
                <Text style={s.itemDesc}>{(item.item as any).description}</Text>
                <Text style={s.itemQty}>x{item.quantity}</Text>
              </View>
              <View style={s.itemActions}>
                {tab === 'pill' && (
                  <TouchableOpacity style={s.useButton} onPress={() => game.doUsePill(item.item.id)}>
                    <Text style={s.useButtonText}>使用</Text>
                  </TouchableOpacity>
                )}
                {tab === 'equipment' && (
                  <TouchableOpacity style={s.useButton} onPress={() => game.doEquip(item.item.id)}>
                    <Text style={s.useButtonText}>装备</Text>
                  </TouchableOpacity>
                )}
                {tab === 'skill' && !player.skills.includes(item.item.id) && (
                  <TouchableOpacity style={s.useButton} onPress={() => game.doLearnSkill(item.item.id)}>
                    <Text style={s.useButtonText}>学习</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity style={s.backLink} onPress={() => game.setScreen('main')}>
        <Text style={s.backLinkText}>返回</Text>
      </TouchableOpacity>
    </View>
  );
}

// 功法面板
function SkillsPanel({ game }: { game: any }) {
  const player = game.player!;
  const learnedSkills = player.skills.map((id: string) => SKILLS.find(s => s.id === id)).filter(Boolean);

  return (
    <View style={s.panel}>
      <Text style={s.panelTitle}>功法</Text>

      <ScrollView style={s.skillList}>
        {learnedSkills.map((skill: any) => skill && (
          <View key={skill.id} style={s.skillCard}>
            <View style={s.skillHeader}>
              <Text style={s.skillName}>{skill.name}</Text>
              <Text style={s.skillType}>
                {skill.type === 'attack' ? '攻击' : skill.type === 'defense' ? '防御' : skill.type === 'heal' ? '治疗' : '辅助'}
              </Text>
            </View>
            <Text style={s.skillDesc}>{skill.description}</Text>
            <View style={s.skillStats}>
              <Text style={s.skillStat}>威力：{skill.power}</Text>
              <Text style={s.skillStat}>消耗：{skill.cost}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <TouchableOpacity style={s.backLink} onPress={() => game.setScreen('main')}>
        <Text style={s.backLinkText}>返回</Text>
      </TouchableOpacity>
    </View>
  );
}

// 战斗界面
function CombatScreen({ game }: { game: any }) {
  const combat = game.combat!;
  const player = game.player!;
  const [showSkills, setShowSkills] = useState(false);
  const [showPills, setShowPills] = useState(false);

  const enemyHpPercent = (combat.enemyHp / combat.enemy.stats.maxHp) * 100;
  const playerHpPercent = (combat.playerHp / player.stats.maxHp) * 100;

  const learnedSkills = player.skills.map((id: string) => SKILLS.find(s => s.id === id)).filter(Boolean);
  const pills = player.inventory.filter((i: any) => i.itemType === 'pill' && (i.item as any).type === 'heal');

  return (
    <Screen>
      <View style={s.combatContainer}>
        {/* 敌人信息 */}
        <View style={s.enemySection}>
          <Text style={s.enemyName}>{combat.enemy.name}</Text>
          <View style={s.hpBar}>
            <View style={[s.hpFill, { width: `${Math.max(enemyHpPercent, 0)}%` }]} />
          </View>
          <Text style={s.hpText}>{Math.max(combat.enemyHp, 0)}/{combat.enemy.stats.maxHp}</Text>
        </View>

        {/* 战斗日志 */}
        <ScrollView style={s.combatLog}>
          {combat.log.map((msg: string, i: number) => (
            <Text key={i} style={s.logText}>{msg}</Text>
          ))}
        </ScrollView>

        {/* 玩家状态 */}
        <View style={s.playerCombatStatus}>
          <Text style={s.playerCombatName}>{player.name}</Text>
          <View style={s.hpBar}>
            <View style={[s.hpFill, s.playerHpFill, { width: `${Math.max(playerHpPercent, 0)}%` }]} />
          </View>
          <Text style={s.hpText}>{Math.max(combat.playerHp, 0)}/{player.stats.maxHp}</Text>
          <Text style={s.spText}>灵力：{combat.playerSpiritPower}/{player.maxSpiritPower}</Text>
        </View>

        {/* 操作按钮 */}
        {!combat.isFinished ? (
          <View style={s.combatActions}>
            {!showSkills && !showPills ? (
              <>
                <TouchableOpacity style={s.combatButton} onPress={() => game.doCombatAction('attack')}>
                  <FontAwesome6 name="sword" size={20} color={COLORS.gold} />
                  <Text style={s.combatButtonText}>攻击</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.combatButton} onPress={() => setShowSkills(true)}>
                  <FontAwesome6 name="book" size={20} color={COLORS.purpleLight} />
                  <Text style={s.combatButtonText}>功法</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.combatButton} onPress={() => setShowPills(true)}>
                  <FontAwesome6 name="flask" size={20} color={COLORS.greenLight} />
                  <Text style={s.combatButtonText}>丹药</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.combatButton} onPress={() => game.doCombatAction('flee')}>
                  <FontAwesome6 name="person-running" size={20} color={COLORS.textMuted} />
                  <Text style={s.combatButtonText}>逃跑</Text>
                </TouchableOpacity>
              </>
            ) : showSkills ? (
              <ScrollView style={s.skillSelect}>
                {learnedSkills.filter((sk: any) => sk.type === 'attack' || sk.type === 'heal').map((skill: any) => (
                  <TouchableOpacity
                    key={skill.id}
                    style={[s.skillButton, combat.playerSpiritPower < skill.cost && s.disabledButton]}
                    onPress={() => {
                      game.doCombatAction('skill', skill.id);
                      setShowSkills(false);
                    }}
                    disabled={combat.playerSpiritPower < skill.cost}
                  >
                    <Text style={s.skillButtonName}>{skill.name}</Text>
                    <Text style={s.skillButtonCost}>灵力：{skill.cost}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity style={s.cancelButton} onPress={() => setShowSkills(false)}>
                  <Text style={s.cancelButtonText}>取消</Text>
                </TouchableOpacity>
              </ScrollView>
            ) : (
              <ScrollView style={s.skillSelect}>
                {pills.map((item: any) => (
                  <TouchableOpacity
                    key={item.item.id}
                    style={s.skillButton}
                    onPress={() => {
                      game.doCombatAction('pill', undefined, item.item.id);
                      setShowPills(false);
                    }}
                  >
                    <Text style={s.skillButtonName}>{item.item.name} x{item.quantity}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity style={s.cancelButton} onPress={() => setShowPills(false)}>
                  <Text style={s.cancelButtonText}>取消</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        ) : (
          <TouchableOpacity style={s.primaryButton} onPress={game.endCombat}>
            <Text style={s.primaryButtonText}>
              {combat.result === 'win' ? '收取战利品' : combat.result === 'flee' ? '离开' : '重新开始'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </Screen>
  );
}

// 功能按钮组件
function ActionButton({ icon, label, color, onPress }: { icon: any; label: string; color: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={s.actionButton} onPress={onPress}>
      <View style={[s.actionIcon, { backgroundColor: color + '30' }]}>
        <FontAwesome6 name={icon} size={24} color={color} />
      </View>
      <Text style={s.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: COLORS.bg },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  
  // 标题画面
  titleContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg, padding: 24 },
  title: { fontSize: 56, fontWeight: 'bold', color: COLORS.gold, marginBottom: 8 },
  subtitle: { fontSize: 16, color: COLORS.textMuted, marginBottom: 48 },
  titleButtons: { width: '100%', maxWidth: 280 },
  
  // 按钮
  primaryButton: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.gold, borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 12 },
  primaryButtonText: { color: COLORS.gold, fontSize: 18, fontWeight: 'bold' },
  secondaryButton: { borderColor: COLORS.textMuted },
  disabledButton: { opacity: 0.5 },
  backButton: { padding: 12, alignItems: 'center' },
  backButtonText: { color: COLORS.textMuted, fontSize: 14 },
  
  // 头部
  header: { backgroundColor: COLORS.bgLight, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.card },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  playerName: { fontSize: 20, fontWeight: 'bold', color: COLORS.gold },
  realmText: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },
  headerRight: { alignItems: 'flex-end' },
  goldText: { color: COLORS.gold, fontSize: 14, marginBottom: 4 },
  spiritRootText: { color: COLORS.purpleLight, fontSize: 12 },
  
  // 进度条
  barContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  barLabel: { width: 36, fontSize: 12, color: COLORS.textMuted },
  bar: { flex: 1, height: 8, backgroundColor: COLORS.card, borderRadius: 4, marginHorizontal: 8, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  barValue: { width: 80, fontSize: 11, color: COLORS.textMuted, textAlign: 'right' },
  
  // 主操作
  mainActions: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
  actionButton: { alignItems: 'center' },
  actionIcon: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  actionLabel: { color: COLORS.text, fontSize: 12 },
  
  // 快捷操作
  quickActions: { flexDirection: 'row', justifyContent: 'center', marginBottom: 16 },
  quickButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, marginRight: 12 },
  quickButtonText: { color: COLORS.text, fontSize: 12, marginLeft: 6 },
  
  // 面板
  panel: { backgroundColor: COLORS.bgLight, borderRadius: 16, padding: 16, marginTop: 8, borderWidth: 1, borderColor: COLORS.card },
  panelTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.gold, marginBottom: 16 },
  backLink: { marginTop: 12, alignItems: 'center' },
  backLinkText: { color: COLORS.textMuted, fontSize: 14 },
  
  // 修炼
  cultivateInfo: { marginBottom: 16 },
  cultivateRealm: { fontSize: 16, color: COLORS.text, marginBottom: 4 },
  cultivateDesc: { fontSize: 13, color: COLORS.textMuted, marginBottom: 8 },
  nextRealm: { fontSize: 14, color: COLORS.goldLight, marginBottom: 4 },
  breakthroughChance: { fontSize: 14, color: COLORS.purpleLight },
  bonusText: { fontSize: 13, color: COLORS.greenLight, marginTop: 8 },
  cultivateButtons: { flexDirection: 'row' },
  cultivateButton: { flex: 1, backgroundColor: COLORS.card, borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.card, marginRight: 8 },
  breakthroughButton: { borderColor: COLORS.purpleLight },
  cultivateButtonText: { color: COLORS.text, fontSize: 14, marginTop: 8 },
  
  // 探索
  realmList: { maxHeight: 300 },
  realmCard: { backgroundColor: COLORS.card, borderRadius: 12, padding: 12, marginBottom: 8 },
  realmCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  realmCardName: { fontSize: 16, color: COLORS.gold, fontWeight: 'bold' },
  realmCardReq: { fontSize: 12, color: COLORS.textMuted },
  realmCardDesc: { fontSize: 13, color: COLORS.text },
  
  // 背包
  equipSlots: { flexDirection: 'row', marginBottom: 12 },
  equipSlot: { flex: 1, backgroundColor: COLORS.card, borderRadius: 8, padding: 8, alignItems: 'center', marginRight: 8 },
  equipSlotLabel: { fontSize: 11, color: COLORS.textMuted, marginBottom: 4 },
  equipSlotValue: { fontSize: 12, color: COLORS.text },
  tabBar: { flexDirection: 'row', marginBottom: 12 },
  tab: { flex: 1, padding: 10, alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 8, marginHorizontal: 4 },
  tabActive: { backgroundColor: COLORS.gold },
  tabText: { color: COLORS.textMuted, fontSize: 13 },
  tabTextActive: { color: COLORS.bg, fontWeight: 'bold' },
  itemList: { maxHeight: 200 },
  itemCard: { flexDirection: 'row', backgroundColor: COLORS.card, borderRadius: 8, padding: 12, marginBottom: 8, alignItems: 'center' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, color: COLORS.text, fontWeight: 'bold' },
  itemDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  itemQty: { fontSize: 12, color: COLORS.gold, marginTop: 2 },
  itemActions: { marginLeft: 8 },
  useButton: { backgroundColor: COLORS.gold, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  useButtonText: { color: COLORS.bg, fontSize: 12, fontWeight: 'bold' },
  emptyText: { color: COLORS.textMuted, textAlign: 'center', padding: 20 },
  
  // 功法
  skillList: { maxHeight: 300 },
  skillCard: { backgroundColor: COLORS.card, borderRadius: 12, padding: 12, marginBottom: 8 },
  skillHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  skillName: { fontSize: 16, color: COLORS.gold, fontWeight: 'bold' },
  skillType: { fontSize: 12, color: COLORS.purpleLight, backgroundColor: COLORS.purpleLight + '20', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  skillDesc: { fontSize: 13, color: COLORS.text, marginBottom: 8 },
  skillStats: { flexDirection: 'row' },
  skillStat: { fontSize: 12, color: COLORS.textMuted, marginRight: 16 },
  
  // 创建角色
  createContainer: { flex: 1, padding: 24, backgroundColor: COLORS.bg },
  createTitle: { fontSize: 24, fontWeight: 'bold', color: COLORS.gold, textAlign: 'center', marginBottom: 24 },
  inputLabel: { fontSize: 14, color: COLORS.text, marginBottom: 8 },
  nameInput: { backgroundColor: COLORS.card, borderRadius: 12, padding: 16, color: COLORS.text, fontSize: 16, marginBottom: 24, borderWidth: 1, borderColor: COLORS.gold },
  rootGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 24 },
  rootCard: { width: (width - 80) / 3, backgroundColor: COLORS.card, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 2, borderColor: 'transparent', marginBottom: 8, marginRight: 8 },
  rootCardSelected: { borderColor: COLORS.gold, backgroundColor: COLORS.gold + '20' },
  rootName: { fontSize: 20, fontWeight: 'bold', color: COLORS.text, marginBottom: 4 },
  rootNameSelected: { color: COLORS.gold },
  rootDesc: { fontSize: 12, color: COLORS.textMuted, marginBottom: 2 },
  rootBonus: { fontSize: 11, color: COLORS.greenLight },
  
  // 战斗
  combatContainer: { flex: 1, padding: 16, backgroundColor: COLORS.bg },
  enemySection: { backgroundColor: COLORS.bgLight, borderRadius: 16, padding: 16, marginBottom: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.red },
  enemyName: { fontSize: 20, fontWeight: 'bold', color: COLORS.redLight, marginBottom: 8 },
  hpBar: { width: '100%', height: 12, backgroundColor: COLORS.card, borderRadius: 6, overflow: 'hidden', marginBottom: 4 },
  hpFill: { height: '100%', backgroundColor: COLORS.redLight, borderRadius: 6 },
  playerHpFill: { backgroundColor: COLORS.greenLight },
  hpText: { fontSize: 12, color: COLORS.textMuted },
  spText: { fontSize: 12, color: COLORS.purpleLight, marginTop: 4 },
  combatLog: { flex: 1, backgroundColor: COLORS.bgLight, borderRadius: 12, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: COLORS.card },
  logText: { fontSize: 13, color: COLORS.text, marginBottom: 4 },
  playerCombatStatus: { backgroundColor: COLORS.bgLight, borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.green },
  playerCombatName: { fontSize: 16, fontWeight: 'bold', color: COLORS.gold, marginBottom: 8 },
  combatActions: { flexDirection: 'row', justifyContent: 'space-around' },
  combatButton: { alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 12, padding: 12, width: 72 },
  combatButtonText: { color: COLORS.text, fontSize: 12, marginTop: 4 },
  skillSelect: { maxHeight: 200 },
  skillButton: { backgroundColor: COLORS.card, borderRadius: 8, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between' },
  skillButtonName: { color: COLORS.text, fontSize: 14 },
  skillButtonCost: { color: COLORS.purpleLight, fontSize: 12 },
  cancelButton: { backgroundColor: COLORS.textMuted + '30', borderRadius: 8, padding: 12, alignItems: 'center' },
  cancelButtonText: { color: COLORS.text, fontSize: 14 },
  
  // 消息
  messageBox: { backgroundColor: COLORS.gold + '20', borderRadius: 8, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: COLORS.gold },
  messageText: { color: COLORS.gold, fontSize: 14, textAlign: 'center' },
  text: { color: COLORS.text },
});
