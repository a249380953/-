import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Dimensions,
} from 'react-native';
import { Video } from 'expo-av';
import { Screen } from '@/components/Screen';

const { width } = Dimensions.get('window');
const EXPO_PUBLIC_BACKEND_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;

type VideoRatio = '16:9' | '9:16' | '1:1';

const RATIO_OPTIONS: { label: string; value: VideoRatio }[] = [
  { label: '横屏 16:9', value: '16:9' },
  { label: '竖屏 9:16', value: '9:16' },
  { label: '方形 1:1', value: '1:1' },
];

const DURATION_OPTIONS = [4, 5, 6, 8, 10, 12];

const EXAMPLE_PROMPTS = [
  '一只可爱的橘猫在阳光下的草地上打滚，画面温馨治愈',
  '未来城市中飞行汽车穿梭于摩天大楼之间，赛博朋克风格',
  '樱花树下，花瓣随风飘落，日式庭院的宁静午后',
  '海浪拍打着礁石，夕阳将天空染成金红色，壮美的海岸线',
];

export default function VideoScreen() {
  const [prompt, setPrompt] = useState('');
  const [ratio, setRatio] = useState<VideoRatio>('16:9');
  const [duration, setDuration] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState('');

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      Alert.alert('提示', '请输入视频描述');
      return;
    }

    setIsGenerating(true);
    setVideoUrl(null);
    setProgress('正在生成视频，请稍候...');

    try {
      /**
       * 服务端文件：server/src/index.ts
       * 接口：POST /api/v1/video/generate
       * Body 参数：prompt: string, duration?: number, ratio?: string, imageUrl?: string
       */
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/video/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, duration, ratio }),
      });

      const data = await response.json();

      if (data.success && data.videoUrl) {
        setVideoUrl(data.videoUrl);
        setProgress('');
      } else {
        Alert.alert('生成失败', data.error || '请重试');
        setProgress('');
      }
    } catch (error) {
      Alert.alert('错误', '网络连接失败，请重试');
      setProgress('');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExamplePrompt = (example: string) => {
    setPrompt(example);
  };

  const getVideoHeight = () => {
    const videoWidth = width - 40;
    switch (ratio) {
      case '16:9': return videoWidth * 9 / 16;
      case '9:16': return videoWidth * 16 / 9;
      case '1:1': return videoWidth;
      default: return videoWidth * 9 / 16;
    }
  };

  return (
    <Screen>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>AI 视频生成</Text>
          <Text style={styles.subtitle}>用文字描述，AI 为你创作视频</Text>
        </View>

        {/* Prompt Input */}
        <View style={styles.section}>
          <Text style={styles.label}>视频描述</Text>
          <TextInput
            style={styles.promptInput}
            placeholder="描述你想要的视频内容..."
            placeholderTextColor="#999"
            value={prompt}
            onChangeText={setPrompt}
            multiline
            maxLength={500}
          />
          <Text style={styles.charCount}>{prompt.length}/500</Text>
        </View>

        {/* Example Prompts */}
        <View style={styles.section}>
          <Text style={styles.label}>示例描述</Text>
          <View style={styles.exampleContainer}>
            {EXAMPLE_PROMPTS.map((example, index) => (
              <TouchableOpacity
                key={index}
                style={styles.exampleChip}
                onPress={() => handleExamplePrompt(example)}
              >
                <Text style={styles.exampleText} numberOfLines={1}>{example}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Ratio Selection */}
        <View style={styles.section}>
          <Text style={styles.label}>画面比例</Text>
          <View style={styles.optionRow}>
            {RATIO_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[styles.optionButton, ratio === option.value && styles.optionButtonActive]}
                onPress={() => setRatio(option.value)}
              >
                <Text style={[styles.optionText, ratio === option.value && styles.optionTextActive]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Duration Selection */}
        <View style={styles.section}>
          <Text style={styles.label}>视频时长（秒）</Text>
          <View style={styles.optionRow}>
            {DURATION_OPTIONS.map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.durationButton, duration === d && styles.durationButtonActive]}
                onPress={() => setDuration(d)}
              >
                <Text style={[styles.durationText, duration === d && styles.durationTextActive]}>
                  {d}s
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Generate Button */}
        <TouchableOpacity
          style={[styles.generateButton, isGenerating && styles.generateButtonDisabled]}
          onPress={handleGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? (
            <View style={styles.buttonContent}>
              <ActivityIndicator color="#fff" />
              <Text style={styles.generateButtonText}>  生成中...</Text>
            </View>
          ) : (
            <Text style={styles.generateButtonText}>生成视频</Text>
          )}
        </TouchableOpacity>

        {/* Progress */}
        {progress ? (
          <View style={styles.progressContainer}>
            <ActivityIndicator color="#6366f1" />
            <Text style={styles.progressText}>{progress}</Text>
          </View>
        ) : null}

        {/* Video Result */}
        {videoUrl ? (
          <View style={styles.resultSection}>
            <Text style={styles.label}>生成结果</Text>
            <View style={[styles.videoContainer, { height: getVideoHeight() }]}>
              <Video
                source={{ uri: videoUrl }}
                style={styles.video}
                useNativeControls
                shouldPlay
                isLooping
              />
            </View>
            <TouchableOpacity
              style={styles.downloadButton}
              onPress={() => {
                Alert.alert('视频链接', videoUrl);
              }}
            >
              <Text style={styles.downloadButtonText}>复制链接</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  header: {
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 10,
  },
  promptInput: {
    backgroundColor: '#1a1a24',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#fff',
    minHeight: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#2a2a3a',
  },
  charCount: {
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
    marginTop: 4,
  },
  exampleContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  exampleChip: {
    backgroundColor: '#1a1a24',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#2a2a3a',
    maxWidth: '100%',
  },
  exampleText: {
    fontSize: 13,
    color: '#aaa',
  },
  optionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  optionButton: {
    flex: 1,
    backgroundColor: '#1a1a24',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a3a',
  },
  optionButtonActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  optionText: {
    fontSize: 13,
    color: '#888',
  },
  optionTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  durationButton: {
    flex: 1,
    backgroundColor: '#1a1a24',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a3a',
  },
  durationButtonActive: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  durationText: {
    fontSize: 14,
    color: '#888',
  },
  durationTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  generateButton: {
    backgroundColor: '#6366f1',
    marginHorizontal: 20,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  generateButtonDisabled: {
    opacity: 0.7,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 10,
  },
  progressText: {
    fontSize: 14,
    color: '#888',
  },
  resultSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  videoContainer: {
    backgroundColor: '#000',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
  },
  video: {
    flex: 1,
  },
  downloadButton: {
    backgroundColor: '#1a1a24',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a3a',
  },
  downloadButtonText: {
    fontSize: 15,
    color: '#6366f1',
    fontWeight: '600',
  },
});
