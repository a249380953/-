import AsyncStorage from '@react-native-async-storage/async-storage';
import { Player, GameSave } from './types';

const SAVE_KEY = '@xiuxian_game_save';

// 保存游戏
export async function saveGame(player: Player): Promise<void> {
  const save: GameSave = {
    player,
    timestamp: Date.now(),
  };
  try {
    await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (error) {
    console.error('Failed to save game:', error);
  }
}

// 加载游戏
export async function loadGame(): Promise<Player | null> {
  try {
    const data = await AsyncStorage.getItem(SAVE_KEY);
    if (data) {
      const save: GameSave = JSON.parse(data);
      return save.player;
    }
  } catch (error) {
    console.error('Failed to load game:', error);
  }
  return null;
}

// 删除存档
export async function deleteSave(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SAVE_KEY);
  } catch (error) {
    console.error('Failed to delete save:', error);
  }
}

// 检查是否有存档
export async function hasSave(): Promise<boolean> {
  try {
    const data = await AsyncStorage.getItem(SAVE_KEY);
    return data !== null;
  } catch {
    return false;
  }
}
