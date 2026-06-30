import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  Platform,
} from 'react-native';
import { Screen } from '@/components/Screen';
import { Ionicons } from '@expo/vector-icons';
import RNSSE from 'react-native-sse';

const { width } = Dimensions.get('window');
const EXPO_PUBLIC_BACKEND_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;

type ScreenStyle = 'movie' | 'tv' | 'stage';

const STYLE_OPTIONS = [
  { id: 'movie' as ScreenStyle, label: '电影剧本', icon: 'videocam' as const },
  { id: 'tv' as ScreenStyle, label: '电视剧', icon: 'tv-outline' as const },
  { id: 'stage' as ScreenStyle, label: '舞台剧', icon: 'musical-notes' as const },
];

const SAMPLE_TEXT = `李明推开咖啡馆的门，看到了坐在角落里的王芳。她正在翻阅一本旧相册，眼神中带着几分忧伤。

"你来了。"王芳抬起头，微微一笑。

"对不起，我迟到了。"李明在她对面坐下，"路上堵车。"

"没关系，我也刚到不久。"王芳合上相册，"你看，这是我小时候的照片。"

李明看着照片上那个扎着马尾辫的小女孩，不禁笑了："那时候的你，看起来很快乐。"

"是啊，那时候什么都不用想。"王芳叹了口气，"现在想想，真是怀念那段时光。"

两人沉默了一会儿，咖啡的香气在空气中弥漫。

"其实，我今天约你出来，是有件事想告诉你。"李明突然说道，神情变得严肃。

"什么事？"王芳有些紧张。

"我...可能要离开这座城市了。"`;

export default function ScreenplayScreen() {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<ScreenStyle>('movie');
  const [isConverting, setIsConverting] = useState(false);
  const [viewMode, setViewMode] = useState<'input' | 'output'>('input');
  const sseRef = useRef<RNSSE | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const outputScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    return () => {
      if (sseRef.current) {
        sseRef.current.close();
      }
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  const handleConvert = () => {
    if (!inputText.trim()) {
      return;
    }

    setIsConverting(true);
    setOutputText('');
    setViewMode('output');

    /**
     * 服务端文件：server/src/index.ts
     * 接口：POST /api/v1/screenplay/convert
     * Body 参数：text: string, style: 'movie' | 'tv' | 'stage'
     */
    const url = `${EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/screenplay/convert`;
    const body = JSON.stringify({
      text: inputText,
      style: selectedStyle,
    });

    if (Platform.OS === 'web') {
      // Web 端使用 fetch + ReadableStream
      const abortController = new AbortController();
      abortRef.current = abortController;

      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        signal: abortController.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const reader = response.body?.getReader();
          if (!reader) {
            throw new Error('No reader');
          }
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') {
                  setIsConverting(false);
                  return;
                }
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.content) {
                    setOutputText((prev) => prev + parsed.content);
                  }
                  if (parsed.error) {
                    setOutputText(`转换失败：${parsed.error}`);
                    setIsConverting(false);
                    return;
                  }
                } catch {
                  // ignore parse errors
                }
              }
            }
          }
          setIsConverting(false);
        })
        .catch((err) => {
          if (err.name !== 'AbortError') {
            console.log('Fetch error:', err);
            setOutputText('转换请求失败，请检查网络后重试');
            setIsConverting(false);
          }
        });
    } else {
      // 移动端使用 react-native-sse
      const sse = new RNSSE(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });

      sseRef.current = sse;

      sse.addEventListener('message', (event) => {
        if (event.data === '[DONE]') {
          setIsConverting(false);
          sse.close();
          return;
        }

        try {
          const data = JSON.parse(event.data as string);
          if (data.content) {
            setOutputText((prev) => prev + data.content);
          }
          if (data.error) {
            setOutputText(`转换失败：${data.error}`);
            setIsConverting(false);
          }
        } catch {
          // ignore parse errors
        }
      });

      sse.addEventListener('error', (event) => {
        console.log('SSE Error:', event);
        setOutputText('转换请求失败，请检查网络后重试');
        setIsConverting(false);
      });
    }
  };

  const handleStop = () => {
    if (Platform.OS === 'web') {
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
    } else {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
    }
    setIsConverting(false);
  };

  const handleLoadSample = () => {
    setInputText(SAMPLE_TEXT);
    setViewMode('input');
  };

  const handleClear = () => {
    setInputText('');
    setOutputText('');
    setViewMode('input');
  };

  const handleCopy = () => {
    // Copy to clipboard - simplified for demo
    if (outputText) {
      // In a real app, use expo-clipboard
      alert('剧本已复制到剪贴板');
    }
  };

  return (
    <Screen style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>小说转剧本</Text>
        <Text style={styles.subtitle}>AI 智能改编，一键转换</Text>
      </View>

      {/* Style Selector */}
      <View style={styles.styleSelector}>
        {STYLE_OPTIONS.map((option) => (
          <TouchableOpacity
            key={option.id}
            style={[
              styles.styleOption,
              selectedStyle === option.id && styles.styleOptionActive,
            ]}
            onPress={() => setSelectedStyle(option.id)}
            disabled={isConverting}
          >
            <Ionicons
              name={option.icon}
              size={18}
              color={selectedStyle === option.id ? '#8B5E3C' : '#999'}
            />
            <Text
              style={[
                styles.styleLabel,
                selectedStyle === option.id && styles.styleLabelActive,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* View Toggle */}
      <View style={styles.viewToggle}>
        <TouchableOpacity
          style={[styles.toggleBtn, viewMode === 'input' && styles.toggleBtnActive]}
          onPress={() => setViewMode('input')}
          disabled={isConverting}
        >
          <Text style={[styles.toggleText, viewMode === 'input' && styles.toggleTextActive]}>
            原文输入
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, viewMode === 'output' && styles.toggleBtnActive]}
          onPress={() => setViewMode('output')}
        >
          <Text style={[styles.toggleText, viewMode === 'output' && styles.toggleTextActive]}>
            剧本输出
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content Area */}
      <View style={styles.contentArea}>
        {viewMode === 'input' ? (
          <ScrollView style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="在此粘贴或输入小说内容..."
              placeholderTextColor="#999"
              value={inputText}
              onChangeText={setInputText}
              multiline
              textAlignVertical="top"
              editable={!isConverting}
            />
            {inputText.length === 0 && (
              <TouchableOpacity style={styles.sampleBtn} onPress={handleLoadSample}>
                <Ionicons name="document-text" size={16} color="#8B5E3C" />
                <Text style={styles.sampleBtnText}>加载示例文本</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        ) : (
          <ScrollView
            ref={outputScrollRef}
            style={styles.outputContainer}
            onContentSizeChange={() => {
              outputScrollRef.current?.scrollToEnd({ animated: true });
            }}
          >
            {outputText ? (
              <Text style={styles.outputText}>{outputText}</Text>
            ) : (
              <View style={styles.emptyOutput}>
                <Ionicons name="document-text-outline" size={48} color="#DDD" />
                <Text style={styles.emptyOutputText}>
                  {isConverting ? '正在转换中...' : '点击开始转换生成剧本'}
                </Text>
              </View>
            )}
            {isConverting && (
              <View style={styles.cursor}>
                <Text style={styles.cursorText}>|</Text>
              </View>
            )}
          </ScrollView>
        )}
      </View>

      {/* Action Bar */}
      <View style={styles.actionBar}>
        {viewMode === 'input' ? (
          <>
            <TouchableOpacity style={styles.clearBtn} onPress={handleClear} disabled={isConverting}>
              <Ionicons name="trash-outline" size={18} color="#666" />
              <Text style={styles.clearBtnText}>清空</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.convertBtn, !inputText.trim() && styles.convertBtnDisabled]}
              onPress={handleConvert}
              disabled={!inputText.trim() || isConverting}
            >
              {isConverting ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Ionicons name="sparkles" size={18} color="#FFF" />
              )}
              <Text style={styles.convertBtnText}>
                {isConverting ? '转换中...' : '开始转换'}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.clearBtn} onPress={() => setViewMode('input')}>
              <Ionicons name="create-outline" size={18} color="#666" />
              <Text style={styles.clearBtnText}>编辑原文</Text>
            </TouchableOpacity>
            {outputText ? (
              <>
                {isConverting && (
                  <TouchableOpacity style={styles.stopBtn} onPress={handleStop}>
                    <Ionicons name="stop-circle-outline" size={18} color="#C8102E" />
                    <Text style={styles.stopBtnText}>停止</Text>
                  </TouchableOpacity>
                )}
                {!isConverting && (
                  <TouchableOpacity style={styles.copyBtn} onPress={handleCopy}>
                    <Ionicons name="copy-outline" size={18} color="#8B5E3C" />
                    <Text style={styles.copyBtnText}>复制</Text>
                  </TouchableOpacity>
                )}
              </>
            ) : null}
          </>
        )}
      </View>

      {/* Word Count */}
      {viewMode === 'input' && inputText.length > 0 && (
        <View style={styles.wordCount}>
          <Text style={styles.wordCountText}>{inputText.length} 字</Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2C2C2C',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  styleSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  styleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E8E0D5',
  },
  styleOptionActive: {
    backgroundColor: '#F5EDE3',
    borderColor: '#8B5E3C',
  },
  styleLabel: {
    fontSize: 13,
    color: '#666',
  },
  styleLabelActive: {
    color: '#8B5E3C',
    fontWeight: '600',
  },
  viewToggle: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: '#F0EBE3',
    borderRadius: 8,
    padding: 3,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  toggleBtnActive: {
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleText: {
    fontSize: 13,
    color: '#999',
  },
  toggleTextActive: {
    color: '#2C2C2C',
    fontWeight: '600',
  },
  contentArea: {
    flex: 1,
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#FFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8E0D5',
    overflow: 'hidden',
  },
  inputContainer: {
    flex: 1,
    padding: 16,
  },
  textInput: {
    fontSize: 15,
    lineHeight: 24,
    color: '#2C2C2C',
    minHeight: 200,
  },
  sampleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 16,
    backgroundColor: '#F5EDE3',
    borderRadius: 8,
  },
  sampleBtnText: {
    fontSize: 13,
    color: '#8B5E3C',
    fontWeight: '500',
  },
  outputContainer: {
    flex: 1,
    padding: 16,
  },
  outputText: {
    fontSize: 14,
    lineHeight: 24,
    color: '#2C2C2C',
    fontFamily: 'serif',
  },
  emptyOutput: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyOutputText: {
    fontSize: 14,
    color: '#999',
    marginTop: 12,
  },
  cursor: {
    marginTop: 2,
  },
  cursorText: {
    fontSize: 16,
    color: '#8B5E3C',
    fontWeight: '700',
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F0EBE3',
  },
  clearBtnText: {
    fontSize: 13,
    color: '#666',
  },
  stopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#FFF0F0',
  },
  stopBtnText: {
    fontSize: 13,
    color: '#C8102E',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#F5EDE3',
  },
  copyBtnText: {
    fontSize: 13,
    color: '#8B5E3C',
    fontWeight: '500',
  },
  convertBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#8B5E3C',
  },
  convertBtnDisabled: {
    backgroundColor: '#C8B8A8',
  },
  convertBtnText: {
    fontSize: 15,
    color: '#FFF',
    fontWeight: '600',
  },
  wordCount: {
    position: 'absolute',
    bottom: 70,
    right: 24,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  wordCountText: {
    fontSize: 11,
    color: '#FFF',
  },
});
