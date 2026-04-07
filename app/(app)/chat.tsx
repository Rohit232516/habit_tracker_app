import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, KeyboardAvoidingView, Platform,
  SafeAreaView, TextInput, Pressable, StatusBar, ActivityIndicator,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { useHabits, getDateKey } from '../../src/context/HabitContext';
import { useGemini } from '../../src/hooks/useGemini';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'system';
  timestamp: number;
}

// Build a context string from the user's habit data so Gemini can give personalized answers
function buildHabitContext(habits: ReturnType<typeof useHabits>['habits'], getStreak: ReturnType<typeof useHabits>['getStreak']) {
  const today = getDateKey();
  const total = habits.length;
  const completedToday = habits.filter((h) => h.completions?.[today]).length;
  const percentage = total > 0 ? Math.round((completedToday / total) * 100) : 0;

  const habitSummaries = habits.map((h) => {
    const streak = getStreak(h.id);
    const done = h.completions?.[today] ? 'done' : 'not done';
    return `- "${h.title}" (${h.category}, ${h.frequency}) — today: ${done}, streak: ${streak} days`;
  }).join('\n');

  return `You are a friendly, encouraging habit coach inside a mobile habit tracker app called HabitFlow.
Keep responses concise (2-4 sentences max). Use a warm, motivating tone.

Here is the user's current habit data:
- Total habits: ${total}
- Completed today: ${completedToday}/${total} (${percentage}%)
${habitSummaries ? `\nHabit details:\n${habitSummaries}` : '\nNo habits created yet.'}

Answer the user's question using this data when relevant. If they ask about something unrelated to habits, still answer helpfully but briefly.`;
}

export default function ChatScreen() {
  const { habits, getStreak } = useHabits();
  const { send, loading } = useGemini();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      text: "Hey! I'm your AI Habit Coach powered by Gemini. Ask me about your progress, get motivation, or request habit tips!",
      sender: 'system',
      timestamp: Date.now(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const sendMessage = useCallback(async () => {
    const text = inputText.trim();
    if (!text || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text,
      sender: 'user',
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');

    const systemPrompt = buildHabitContext(habits, getStreak);
    
    // We map existing messages + the new userMsg to Gemini format
    const contents = [...messages, userMsg].map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }],
    })) as import('../../src/services/gemini').ContentMessage[];

    const reply = await send(contents, systemPrompt);

    setMessages((prev) => [
      ...prev,
      {
        id: (Date.now() + 1).toString(),
        text: reply,
        sender: 'system',
        timestamp: Date.now(),
      },
    ]);
  }, [inputText, loading, habits, getStreak, send, messages]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 200);
    }
  }, [messages, loading]);

  const renderMessage = useCallback(
    ({ item }: { item: Message }) => (
      <Animated.View entering={FadeInDown.delay(50).springify()}>
        <View
          style={[
            styles.bubble,
            item.sender === 'user' ? styles.userBubble : styles.systemBubble,
          ]}
        >
          {item.sender === 'system' && (
            <View style={styles.botIcon}>
              <Ionicons name="sparkles" size={12} color={colors.primary} />
            </View>
          )}
          <Text style={[styles.msgText, item.sender === 'user' ? styles.userText : styles.sysText]}>
            {item.text}
          </Text>
        </View>
      </Animated.View>
    ),
    []
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.chatList}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            loading ? (
              <View style={styles.typingRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.typingText}>Gemini is thinking...</Text>
              </View>
            ) : null
          }
        />
        <View style={styles.inputArea}>
          <TextInput
            style={styles.input}
            placeholder="Ask your habit coach..."
            placeholderTextColor={colors.textMuted}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={sendMessage}
            returnKeyType="send"
            editable={!loading}
          />
          <Pressable
            style={[styles.sendBtn, (!inputText.trim() || loading) && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!inputText.trim() || loading}
          >
            <Ionicons
              name="send"
              size={20}
              color={inputText.trim() && !loading ? '#000' : colors.textMuted}
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  chatList: {
    padding: 16,
    paddingBottom: 8,
  },
  bubble: {
    maxWidth: '82%',
    padding: 14,
    borderRadius: 18,
    marginBottom: 10,
  },
  userBubble: {
    backgroundColor: colors.primary,
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  systemBubble: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  botIcon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  msgText: {
    fontSize: 15,
    lineHeight: 21,
  },
  userText: {
    color: '#000',
    fontWeight: '500',
  },
  sysText: {
    color: colors.text,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  typingText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    paddingBottom: 16,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: colors.surfaceLight,
  },
});
