import { useState, useEffect, useCallback } from 'react';
import { Player, CombatState, SpiritRoot } from './types';
import { createPlayer, cultivate, tryBreakthrough, startCombat, playerAction, exploreRealm, usePill, equipItem, learnSkill } from './logic';
import { saveGame, loadGame, deleteSave, hasSave } from './storage';

export type GameScreen = 'title' | 'create' | 'main' | 'cultivate' | 'combat' | 'explore' | 'inventory' | 'skills';

export function useGame() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [screen, setScreen] = useState<GameScreen>('title');
  const [combat, setCombat] = useState<CombatState | null>(null);
  const [message, setMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasSaveFile, setHasSaveFile] = useState(false);
  const [breakthroughBonus, setBreakthroughBonus] = useState(0);

  // 初始化时检查存档
  useEffect(() => {
    const checkSave = async () => {
      const exists = await hasSave();
      setHasSaveFile(exists);
      setIsLoading(false);
    };
    checkSave();
  }, []);

  // 自动保存
  useEffect(() => {
    if (player) {
      saveGame(player);
    }
  }, [player]);

  // 显示消息
  const showMessage = useCallback((msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  }, []);

  // 新游戏
  const startNewGame = useCallback((name: string, spiritRoot: SpiritRoot) => {
    const newPlayer = createPlayer(name, spiritRoot);
    setPlayer(newPlayer);
    setScreen('main');
    showMessage(`欢迎，${name}！修仙之路由此开始。`);
  }, [showMessage]);

  // 继续游戏
  const continueGame = useCallback(async () => {
    const savedPlayer = await loadGame();
    if (savedPlayer) {
      setPlayer(savedPlayer);
      setScreen('main');
    }
  }, []);

  // 修炼
  const doCultivate = useCallback(() => {
    if (!player) return;
    const result = cultivate(player);
    setPlayer(result.player);
    showMessage(result.message);
  }, [player, showMessage]);

  // 突破
  const doBreakthrough = useCallback(() => {
    if (!player) return;
    const result = tryBreakthrough(player, breakthroughBonus);
    setPlayer(result.player);
    setBreakthroughBonus(0);
    showMessage(result.message);
  }, [player, breakthroughBonus, showMessage]);

  // 使用突破丹
  const useBreakthroughPill = useCallback(() => {
    if (!player) return;
    const pillItem = player.inventory.find(i => i.itemType === 'pill' && (i.item as any).type === 'breakthrough');
    if (pillItem) {
      const pill = pillItem.item as any;
      setBreakthroughBonus(prev => prev + pill.effect);
      // 消耗丹药
      const newPlayer = {
        ...player,
        inventory: player.inventory.map(i =>
          i.item.id === pillItem.item.id && i.itemType === 'pill'
            ? { ...i, quantity: i.quantity - 1 }
            : i
        ).filter(i => i.quantity > 0),
      };
      setPlayer(newPlayer);
      showMessage(`使用了【${pill.name}】，突破成功率提升！`);
    }
  }, [player, showMessage]);

  // 开始战斗
  const beginCombat = useCallback((enemyId: string) => {
    if (!player) return;
    const combatState = startCombat(player, enemyId);
    if (combatState) {
      setCombat(combatState);
      setScreen('combat');
    }
  }, [player]);

  // 战斗行动
  const doCombatAction = useCallback((action: 'attack' | 'skill' | 'pill' | 'flee', skillId?: string, pillId?: string) => {
    if (!player || !combat) return;
    const result = playerAction(combat, player, action, skillId, pillId);
    setCombat(result.combat);
    setPlayer(result.player);
    if (result.message) {
      showMessage(result.message);
    }
  }, [player, combat, showMessage]);

  // 结束战斗
  const endCombat = useCallback(() => {
    setCombat(null);
    setScreen('main');
  }, []);

  // 探索
  const doExplore = useCallback((realmId: string) => {
    if (!player) return;
    const result = exploreRealm(player, realmId);
    setPlayer(result.player);
    if (result.enemyId) {
      showMessage(result.message);
      setTimeout(() => beginCombat(result.enemyId!), 1000);
    } else {
      showMessage(result.message);
    }
  }, [player, showMessage, beginCombat]);

  // 使用丹药
  const doUsePill = useCallback((pillId: string) => {
    if (!player) return;
    const result = usePill(player, pillId);
    setPlayer(result.player);
    showMessage(result.message);
  }, [player, showMessage]);

  // 装备
  const doEquip = useCallback((equipmentId: string) => {
    if (!player) return;
    const result = equipItem(player, equipmentId);
    setPlayer(result.player);
    showMessage(result.message);
  }, [player, showMessage]);

  // 学习功法
  const doLearnSkill = useCallback((skillId: string) => {
    if (!player) return;
    const result = learnSkill(player, skillId);
    setPlayer(result.player);
    showMessage(result.message);
  }, [player, showMessage]);

  // 删除存档
  const doDeleteSave = useCallback(async () => {
    await deleteSave();
    setPlayer(null);
    setScreen('title');
    setHasSaveFile(false);
    showMessage('存档已删除');
  }, [showMessage]);

  return {
    player,
    screen,
    setScreen,
    combat,
    message,
    isLoading,
    hasSaveFile,
    breakthroughBonus,
    startNewGame,
    continueGame,
    doCultivate,
    doBreakthrough,
    useBreakthroughPill,
    beginCombat,
    doCombatAction,
    endCombat,
    doExplore,
    doUsePill,
    doEquip,
    doLearnSkill,
    doDeleteSave,
  };
}
