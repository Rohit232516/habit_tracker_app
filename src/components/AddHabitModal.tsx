import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, Modal, ScrollView, Pressable, TextInput, Animated, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, HABIT_CATEGORIES } from '../theme/colors';
import { useHabits } from '../context/HabitContext';

interface AddHabitModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AddHabitModal: React.FC<AddHabitModalProps> = ({ visible, onClose }) => {
  const { addHabit } = useHabits();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');

  // Form validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Animated API for button press
  const submitScale = useRef(new Animated.Value(1)).current;

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = 'Habit name is required';
    if (title.trim().length > 0 && title.trim().length < 3)
      newErrors.title = 'Name must be at least 3 characters';
    if (!selectedCategory) newErrors.category = 'Please select a category';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    // Animate button
    Animated.sequence([
      Animated.timing(submitScale, { toValue: 0.92, duration: 100, useNativeDriver: true }),
      Animated.timing(submitScale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    const cat = HABIT_CATEGORIES.find((c) => c.key === selectedCategory);
    await addHabit({
      title: title.trim(),
      description: description.trim(),
      category: selectedCategory,
      frequency,
      color: cat?.color || colors.primary,
    });

    // Reset form
    setTitle('');
    setDescription('');
    setSelectedCategory('');
    setFrequency('daily');
    setErrors({});
    onClose();
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.modal}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>New Habit</Text>
            <Pressable onPress={handleClose} hitSlop={12}>
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Title Input */}
            <Text style={styles.label}>Habit Name *</Text>
            <TextInput
              style={[styles.input, errors.title ? styles.inputError : null]}
              placeholder="e.g. Morning Meditation"
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={(t) => { setTitle(t); if (errors.title) setErrors((e) => ({ ...e, title: '' })); }}
            />
            {errors.title ? <Text style={styles.errorText}>{errors.title}</Text> : null}

            {/* Description Input */}
            <Text style={styles.label}>Description (optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Add a short description..."
              placeholderTextColor={colors.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />

            {/* Category Picker */}
            <Text style={styles.label}>Category *</Text>
            {errors.category ? <Text style={styles.errorText}>{errors.category}</Text> : null}
            <View style={styles.categoryGrid}>
              {HABIT_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.key;
                return (
                  <Pressable
                    key={cat.key}
                    style={[
                      styles.categoryChip,
                      { borderColor: cat.color },
                      isSelected && { backgroundColor: cat.color },
                    ]}
                    onPress={() => { setSelectedCategory(cat.key); if (errors.category) setErrors((e) => ({ ...e, category: '' })); }}
                  >
                    <Ionicons
                      name={cat.icon as any}
                      size={16}
                      color={isSelected ? '#000' : cat.color}
                    />
                    <Text
                      style={[
                        styles.categoryLabel,
                        { color: isSelected ? '#000' : cat.color },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Frequency */}
            <Text style={styles.label}>Frequency</Text>
            <View style={styles.frequencyRow}>
              <Pressable
                style={[styles.freqBtn, frequency === 'daily' && styles.freqBtnActive]}
                onPress={() => setFrequency('daily')}
              >
                <Ionicons name="today" size={18} color={frequency === 'daily' ? '#000' : colors.textSecondary} />
                <Text style={[styles.freqText, frequency === 'daily' && styles.freqTextActive]}>Daily</Text>
              </Pressable>
              <Pressable
                style={[styles.freqBtn, frequency === 'weekly' && styles.freqBtnActive]}
                onPress={() => setFrequency('weekly')}
              >
                <Ionicons name="calendar" size={18} color={frequency === 'weekly' ? '#000' : colors.textSecondary} />
                <Text style={[styles.freqText, frequency === 'weekly' && styles.freqTextActive]}>Weekly</Text>
              </Pressable>
            </View>

            {/* Submit Button */}
            <Animated.View style={{ transform: [{ scale: submitScale }] }}>
              <Pressable style={styles.submitBtn} onPress={handleSubmit}>
                <Ionicons name="add-circle" size={22} color="#000" />
                <Text style={styles.submitText}>Create Habit</Text>
              </Pressable>
            </Animated.View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.text,
  },
  inputError: {
    borderColor: colors.error,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  errorText: {
    color: colors.error,
    fontSize: 12,
    marginTop: 4,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  categoryLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  frequencyRow: {
    flexDirection: 'row',
    gap: 12,
  },
  freqBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  freqBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  freqText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  freqTextActive: {
    color: '#000',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 24,
    marginBottom: 16,
  },
  submitText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000',
  },
});
