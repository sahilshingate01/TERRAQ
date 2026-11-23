import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Layout } from '@/constants/Layout';
import { useThemeColor } from '@/hooks/useThemeColor';

interface SystemItem {
  id: string;
  name: string;
  category: string;
  location: string;
  status: 'ACTIVE' | 'CALIBRATING' | 'SYNCING';
  battery: string;
  signal: string;
}

const SYSTEMS_DATA: SystemItem[] = [
  {
    id: 'TRQ-01',
    name: 'North Valley Station Alpha',
    category: 'Ground Sensor',
    location: 'Plot A-12 (Elevation 820m)',
    status: 'ACTIVE',
    battery: '98%',
    signal: '-68 dBm',
  },
  {
    id: 'TRQ-02',
    name: 'Ridge Weather Radar',
    category: 'Meteorology',
    location: 'Ridge Point (Elevation 1,140m)',
    status: 'ACTIVE',
    battery: '92%',
    signal: '-74 dBm',
  },
  {
    id: 'TRQ-03',
    name: 'Aquifer Depth Monitor',
    category: 'Hydrology',
    location: 'Basin West (Sub-surface 45m)',
    status: 'CALIBRATING',
    battery: '85%',
    signal: '-82 dBm',
  },
  {
    id: 'TRQ-04',
    name: 'Satellite Relay Transceiver',
    category: 'Comms Uplink',
    location: 'Central Control Mast',
    status: 'SYNCING',
    battery: '100%',
    signal: '-55 dBm',
  },
];

const CATEGORIES = ['All', 'Ground Sensor', 'Meteorology', 'Hydrology', 'Comms Uplink'];

export default function ExploreScreen() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const primaryColor = useThemeColor({}, 'primary');
  const surfaceColor = useThemeColor({}, 'surface');
  const textColor = useThemeColor({}, 'text');
  const borderColor = useThemeColor({}, 'border');
  const placeholderColor = useThemeColor({}, 'textMuted');

  const filteredSystems = SYSTEMS_DATA.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesQuery =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['bottom']} style={styles.safeArea}>
        {/* Search Header */}
        <View style={styles.searchContainer}>
          <View style={[styles.searchBox, { backgroundColor: surfaceColor, borderColor }]}>
            <Ionicons name="search" size={18} color={placeholderColor} />
            <TextInput
              placeholder="Search station, ID, or zone..."
              placeholderTextColor={placeholderColor}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[styles.searchInput, { color: textColor }]}
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={placeholderColor} />
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isSelected ? primaryColor : surfaceColor,
                      borderColor: isSelected ? primaryColor : borderColor,
                    },
                  ]}>
                  <ThemedText
                    type="caption"
                    style={[
                      styles.filterChipText,
                      { color: isSelected ? '#FFFFFF' : textColor, fontWeight: isSelected ? '700' : '500' },
                    ]}>
                    {cat}
                  </ThemedText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Station List */}
        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {filteredSystems.map((item) => (
            <Card key={item.id} style={styles.itemCard}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <ThemedText type="defaultSemiBold">{item.name}</ThemedText>
                  <ThemedText type="caption">{item.id} • {item.category}</ThemedText>
                </View>
                <Badge
                  label={item.status}
                  variant={item.status === 'ACTIVE' ? 'success' : item.status === 'CALIBRATING' ? 'warning' : 'accent'}
                />
              </View>

              <ThemedText type="caption" style={styles.locationText}>
                <Ionicons name="location-outline" size={12} /> {item.location}
              </ThemedText>

              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Ionicons name="battery-charging" size={14} color="#16A34A" />
                  <ThemedText type="caption">{item.battery}</ThemedText>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="wifi" size={14} color="#0284C7" />
                  <ThemedText type="caption">{item.signal}</ThemedText>
                </View>
              </View>
            </Card>
          ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: Layout.spacing.md,
    paddingTop: Layout.spacing.sm,
    paddingBottom: Layout.spacing.xs,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Layout.spacing.sm,
    paddingVertical: Layout.spacing.xs + 2,
    borderRadius: Layout.radius.md,
    borderWidth: 1,
    gap: Layout.spacing.xs,
  },
  searchInput: {
    flex: 1,
    fontSize: Layout.fontSize.sm,
    padding: 0,
  },
  filterSection: {
    paddingVertical: Layout.spacing.xs,
  },
  filterScroll: {
    paddingHorizontal: Layout.spacing.md,
    gap: Layout.spacing.xs,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Layout.radius.full,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: Layout.fontSize.xs,
  },
  listContent: {
    padding: Layout.spacing.md,
    gap: Layout.spacing.sm,
  },
  itemCard: {
    gap: Layout.spacing.xs,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardHeaderLeft: {
    flex: 1,
    paddingRight: 8,
  },
  locationText: {
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    gap: Layout.spacing.md,
    marginTop: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
