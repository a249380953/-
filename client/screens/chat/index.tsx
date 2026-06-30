import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import EventSource from 'react-native-sse';

const EXPO_PUBLIC_BACKEND_BASE_URL = process.env.EXPO_PUBLIC_BACKEND_BASE_URL;

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  isStreaming?: boolean;
}

// System prompt for the AI assistant
const SYSTEM_PROMPT = '你是一个友善、专业的 AI 助手。请用简洁清晰的语言回答用户的问题。如果用户用中文提问，请用中文回答。';

// Typing indicator component for when AI is thinking
const TypingIndicator = () => (
  <View style={styles.typingContainer}>
    <View style={styles.typingDot} />
    <View style={[styles.typingDot, { animationDelay: '0.2s' }]} />
    <View style={[styles.typingDot, { animationDelay: '0.4s' }]} />
  </View>
);

// Message bubble component
const MessageBubble = React.memo(({ message }: { message: Message }) => {
  const isUser = message.role === 'user';

  return (
    <View style={[styles.messageRow, isUser && styles.userMessageRow]}>
      {!isUser && (
        <View style={styles.aiAvatar}>
          <Feather name="cpu" size={18} color="#6C63FF" />
        </View>
      )}
      <View style={[
        styles.bubbleWrapper,
        isUser ? styles.userBubbleWrapper : styles.aiBubbleWrapper,
      ]}>
        <View style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.aiBubble,
        ]}>
          {message.isStreaming && message.content === '' ? (
            <TypingIndicator />
          ) : (
            <Text
              style={[
                styles.messageText,
                isUser ? styles.userMessageText : styles.aiMessageText,
              ]}
            >
              {message.content}
            </Text>
          )}
        </View>
      </View>
      {isUser && (
        <View style={styles.userAvatar}>
          <Feather name="user" size={18} color="#FFFFFF" />
        </View>
      )}
    </View>
  );
});

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const currentSSE = useRef<EventSource | null>(null);

  // Cleanup SSE on unmount
  useEffect(() => {
    return () => {
      if (currentSSE.current) {
        currentSSE.current.close();
      }
    };
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const sendMessage = useCallback(() => {
    const trimmedText = inputText.trim();
    if (!trimmedText || isLoading) return;

    // Close previous SSE connection if any
    if (currentSSE.current) {
      currentSSE.current.close();
      currentSSE.current = null;
    }

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmedText,
    };

    const assistantMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: '',
      isStreaming: true,
    };

    setMessages(prev => [...prev, userMessage, assistantMessage]);
    setInputText('');
    setIsLoading(true);

    // Build messages array for API
    const apiMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: trimmedText },
    ];

    let accumulatedContent = '';

    /**
     * 服务端文件：server/src/index.ts
     * 接口：POST /api/v1/chat/stream
     * Body 参数：messages: { role: 'system' | 'user' | 'assistant', content: string }[]
     */
    const sse = new EventSource(
      `${EXPO_PUBLIC_BACKEND_BASE_URL}/api/v1/chat/stream`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages: apiMessages }),
        pollingInterval: 0,
      }
    );

    currentSSE.current = sse;

    sse.addEventListener('message', (event) => {
      if (event.data === '[DONE]') {
        // Streaming complete
        setMessages(prev =>
          prev.map(m =>
            m.id === assistantMessage.id
              ? { ...m, isStreaming: false }
              : m
          )
        );
        setIsLoading(false);
        sse.close();
        currentSSE.current = null;
        return;
      }
      try {
        const dataStr = event.data ?? '';
        const parsed = JSON.parse(dataStr);
        if (parsed.error) {
          accumulatedContent += `\n\nError: ${parsed.error}`;
          setMessages(prev =>
            prev.map(m =>
              m.id === assistantMessage.id
                ? { ...m, content: accumulatedContent, isStreaming: false }
                : m
            )
          );
          setIsLoading(false);
        } else if (parsed.content) {
          accumulatedContent += parsed.content;
          setMessages(prev =>
            prev.map(m =>
              m.id === assistantMessage.id
                ? { ...m, content: accumulatedContent }
                : m
            )
          );
        }
      } catch {
        // Skip malformed JSON
      }
    });

    sse.addEventListener('error', () => {
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantMessage.id
            ? { ...m, content: accumulatedContent || 'Network error, please check your connection and try again.', isStreaming: false }
            : m
        )
      );
      setIsLoading(false);
      sse.close();
      currentSSE.current = null;
    });
  }, [inputText, isLoading, messages]);

  const clearChat = useCallback(() => {
    if (currentSSE.current) {
      currentSSE.current.close();
      currentSSE.current = null;
    }
    setMessages([]);
    setIsLoading(false);
  }, []);

  const renderMessage = useCallback(({ item }: { item: Message }) => (
    <MessageBubble message={item} />
  ), []);

  const keyExtractor = useCallback((item: Message) => item.id, []);

  // Welcome screen when no messages
  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Feather name="message-circle" size={48} color="#6C63FF" />
      </View>
      <Text style={styles.emptyTitle}>AI Assistant</Text>
      <Text style={styles.emptySubtitle}>
        Ask me anything, I am here to help.
      </Text>
      <View style={styles.suggestionsContainer}>
        {['Explain quantum computing', 'Write a short poem', 'Help me plan a trip'].map((suggestion) => (
          <TouchableOpacity
            key={suggestion}
            style={styles.suggestionChip}
            onPress={() => {
              setInputText(suggestion);
            }}
          >
            <Text style={styles.suggestionText}>{suggestion}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.container, { paddingTop: insets.top }]}
      edges={['left', 'right']}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Feather name="cpu" size={22} color="#6C63FF" />
          </View>
          <View>
            <Text style={styles.headerTitle}>AI Assistant</Text>
            <Text style={styles.headerSubtitle}>Online</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.clearButton}
          onPress={clearChat}
          disabled={messages.length === 0}
        >
          <Feather
            name="trash-2"
            size={20}
            color={messages.length === 0 ? '#B2BEC3' : '#636E72'}
          />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'web' ? 0 : 90}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={keyExtractor}
          style={styles.messageList}
          contentContainerStyle={[
            styles.messageListContent,
            messages.length === 0 && styles.emptyList,
          ]}
          ListEmptyComponent={renderEmpty}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => {
            if (messages.length > 0) {
              flatListRef.current?.scrollToEnd({ animated: false });
            }
          }}
        />

        {/* Input Area */}
        <View style={[styles.inputContainer, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder="Type a message..."
              placeholderTextColor="#B2BEC3"
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={4000}
              returnKeyType="default"
              blurOnSubmit={false}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!inputText.trim() || isLoading) && styles.sendButtonDisabled,
              ]}
              onPress={sendMessage}
              disabled={!inputText.trim() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Feather name="send" size={18} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F0F3',
  },
  flex: {
    flex: 1,
  },
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#F0F0F3',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(108,99,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D3436',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#00B894',
    fontWeight: '500',
    marginTop: 2,
  },
  clearButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8E8EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Messages
  messageList: {
    flex: 1,
  },
  messageListContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  userMessageRow: {
    justifyContent: 'flex-end',
  },
  aiAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(108,99,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  userAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#6C63FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  bubbleWrapper: {
    maxWidth: '75%',
  },
  userBubbleWrapper: {
    alignItems: 'flex-end',
  },
  aiBubbleWrapper: {
    alignItems: 'flex-start',
  },
  bubble: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  userBubble: {
    backgroundColor: '#6C63FF',
    borderBottomRightRadius: 6,
  },
  aiBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 6,
    shadowColor: '#D1D9E6',
    shadowOffset: { width: 2, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 3,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  aiMessageText: {
    color: '#2D3436',
  },
  // Typing indicator
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6C63FF',
    opacity: 0.4,
    marginHorizontal: 3,
  },
  // Empty state
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(108,99,255,0.10)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2D3436',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#636E72',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  suggestionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  suggestionChip: {
    backgroundColor: 'rgba(108,99,255,0.10)',
    borderRadius: 9999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  suggestionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6C63FF',
  },
  // Input area
  inputContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#F0F0F3',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#E8E8EB',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: '#2D3436',
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxHeight: 120,
    lineHeight: 20,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6C63FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#B2BEC3',
  },
});
