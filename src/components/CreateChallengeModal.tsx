import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/Button';
import { ThemedText } from '@/components/ThemedText';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';
import { Competition } from '@/types/domain';

interface CreateChallengeModalProps {
  visible: boolean;
  district: string;
  onClose: () => void;
  onCreate: (input: {
    title: string;
    description: string;
    category: Competition['category'];
    targetValue: number;
    unit: string;
  }) => void;
}

const CATEGORIES: Array<{ id: Competition['category']; label: string; unit: string }> = [
  { id: 'DISTANCE', label: 'Distance', unit: 'km' },
  { id: 'CONQUEST', label: 'Conquest', unit: 'sectors' },
  { id: 'EXPLORATION', label: 'Explore', unit: 'sectors' },
];

export function CreateChallengeModal({
  visible,
  district,
  onClose,
  onCreate,
}: CreateChallengeModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Competition['category']>('DISTANCE');
  const [target, setTarget] = useState('5');

  const cardBg = useThemeColor({}, 'card');
  const surfaceBg = useThemeColor({}, 'surface');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');
  const primaryColor = useThemeColor({}, 'primary');
  const mutedColor = useThemeColor({}, 'textMuted');

  const selectedMeta = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  const handleCreate = () => {
    const num = Math.max(1, Number(target) || 5);
    onCreate({
      title: title.trim() || `${district} ${selectedMeta.label} Sprint`,
      description:
        description.trim() ||
        `Community challenge: complete ${num} ${selectedMeta.unit} in ${district}.`,
      category,
      targetValue: num,
      unit: selectedMeta.unit,
    });
    setTitle('');
    setDescription('');
    setTarget('5');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: cardBg, borderColor }]}>
          <ThemedText type="subtitle">Launch Community Challenge</ThemedText>

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Challenge Title (e.g. Riverfront 5K)"
            placeholderTextColor={mutedColor}
            style={[styles.input, { backgroundColor: surfaceBg, borderColor, color: textColor }]}
          />

          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Short description..."
            placeholderTextColor={mutedColor}
            style={[styles.input, { backgroundColor: surfaceBg, borderColor, color: textColor }]}
          />

          <View style={styles.catRow}>
            {CATEGORIES.map((c) => {
              const active = c.id === category;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCategory(c.id)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active ? primaryColor : surfaceBg,
                      borderColor: active ? primaryColor : borderColor,
                    },
                  ]}>
                  <ThemedText
                    type="caption"
                    style={{ color: active ? '#FFFFFF' : textColor, fontWeight: '600' }}>
                    {c.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            value={target}
            onChangeText={setTarget}
            keyboardType="numeric"
            placeholder={`Target (${selectedMeta.unit})`}
            placeholderTextColor={mutedColor}
            style={[styles.input, { backgroundColor: surfaceBg, borderColor, color: textColor }]}
          />

          <View style={styles.btnRow}>
            <Button title="Cancel" variant="outline" style={{ flex: 1 }} onPress={onClose} />
            <Button title="Create Event" variant="primary" style={{ flex: 1 }} onPress={handleCreate} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    padding: Layout.spacing.md,
  },
  dialog: {
    borderRadius: Layout.radius.xl,
    borderWidth: 1,
    padding: Layout.spacing.lg,
    gap: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: Layout.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: Layout.fontSize.sm,
  },
  catRow: {
    flexDirection: 'row',
    gap: 8,
  },
  catChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
});
