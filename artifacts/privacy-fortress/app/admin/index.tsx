import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { ADMIN_PIN, COLORS } from '@/constants';
import { useFeatureRegistry } from '@/hooks/useFeatureRegistry';
import * as Registry from '@/services/featureRegistry';
import { DynamicFlag } from '@/types';

const CATEGORIES = ['Security', 'Chat', 'UI', 'Media', 'Admin', 'Experimental'] as const;
type Category = (typeof CATEGORIES)[number];

const CATEGORY_COLORS: Record<Category, string> = {
  Security: '#FF4444',
  Chat: COLORS.accent,
  UI: '#4488FF',
  Media: '#FF8800',
  Admin: '#FF44FF',
  Experimental: '#888888',
};

const VALUE_TYPES = ['boolean', 'number', 'string', 'select'] as const;
type ValueType = (typeof VALUE_TYPES)[number];

function PinGate({ onSuccess }: { onSuccess: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (pin === ADMIN_PIN) {
      onSuccess();
    } else {
      setPin('');
      setError('Incorrect PIN');
      setTimeout(() => setError(''), 2000);
    }
  };

  return (
    <View style={pinStyles.container}>
      <Feather name="shield" size={48} color={COLORS.accent} />
      <Text style={pinStyles.title}>Admin Access</Text>
      <TextInput
        style={pinStyles.input}
        value={pin}
        onChangeText={setPin}
        placeholder="Enter 6-digit PIN"
        placeholderTextColor={COLORS.dimmed}
        keyboardType="number-pad"
        maxLength={6}
        secureTextEntry
        selectionColor={COLORS.accent}
        onSubmitEditing={handleSubmit}
      />
      {!!error && <Text style={pinStyles.error}>{error}</Text>}
      <Pressable onPress={handleSubmit} style={pinStyles.btn}>
        <Text style={pinStyles.btnText}>Enter</Text>
      </Pressable>
    </View>
  );
}

const pinStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 32,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    backgroundColor: COLORS.card,
    color: COLORS.text,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 20,
    textAlign: 'center',
    letterSpacing: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  error: {
    color: COLORS.error,
    fontSize: 13,
    fontWeight: '500',
  },
  btn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  btnText: {
    color: '#000000',
    fontWeight: '700',
    fontSize: 16,
  },
});

function FlagCard({
  flag,
  onEdit,
  onRefresh,
}: {
  flag: DynamicFlag;
  onEdit: (flag: DynamicFlag) => void;
  onRefresh: () => void;
}) {
  const catColor = CATEGORY_COLORS[flag.category as Category] ?? COLORS.dimmed;

  const handleToggleEnabled = async (val: boolean) => {
    await Registry.toggleFlag(flag.id, val);
    onRefresh();
  };

  const handleValueChange = async (val: any) => {
    await Registry.updateFlagValue(flag.id, val);
    onRefresh();
  };

  const handleDelete = () => {
    Alert.alert('Delete Flag', `Delete "${flag.label}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await Registry.deleteFeatureFlag(flag.id);
          onRefresh();
        },
      },
    ]);
  };

  return (
    <View style={[cardStyles.card, !flag.enabled && cardStyles.dimmed]}>
      <View style={cardStyles.top}>
        <View style={[cardStyles.badge, { backgroundColor: `${catColor}22` }]}>
          <Text style={[cardStyles.badgeText, { color: catColor }]}>{flag.category}</Text>
        </View>
        <View style={cardStyles.actions}>
          <Pressable onPress={() => onEdit(flag)} style={cardStyles.actionBtn}>
            <Feather name="edit-2" size={14} color={COLORS.dimmed} />
          </Pressable>
          <Pressable onPress={handleDelete} style={cardStyles.actionBtn}>
            <Feather name="trash-2" size={14} color={COLORS.error} />
          </Pressable>
        </View>
      </View>
      <Text style={cardStyles.label}>{flag.label}</Text>
      <Text style={cardStyles.key}>{flag.key}</Text>
      <Text style={cardStyles.description}>{flag.description}</Text>

      <View style={cardStyles.valueRow}>
        {flag.type === 'boolean' && (
          <Switch
            value={!!flag.value}
            onValueChange={handleValueChange}
            disabled={!flag.enabled}
            thumbColor={flag.value ? COLORS.accent : COLORS.dimmed}
            trackColor={{ true: `${COLORS.accent}55`, false: COLORS.border }}
          />
        )}
        {flag.type === 'number' && (
          <TextInput
            style={[cardStyles.valueInput, !flag.enabled && cardStyles.inputDisabled]}
            value={String(flag.value ?? flag.defaultValue)}
            onChangeText={(t) => {
              const n = parseFloat(t);
              if (!isNaN(n)) handleValueChange(n);
            }}
            keyboardType="numeric"
            editable={flag.enabled}
            selectionColor={COLORS.accent}
          />
        )}
        {flag.type === 'string' && (
          <TextInput
            style={[cardStyles.valueInput, !flag.enabled && cardStyles.inputDisabled]}
            value={String(flag.value ?? flag.defaultValue)}
            onChangeText={handleValueChange}
            editable={flag.enabled}
            selectionColor={COLORS.accent}
          />
        )}
        {flag.type === 'select' && flag.options && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {flag.options.map((opt) => (
              <Pressable
                key={opt}
                onPress={() => flag.enabled && handleValueChange(opt)}
                style={[
                  cardStyles.chip,
                  flag.value === opt && cardStyles.chipActive,
                ]}
              >
                <Text style={[cardStyles.chipText, flag.value === opt && cardStyles.chipTextActive]}>
                  {opt}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      <View style={cardStyles.activeRow}>
        <Text style={cardStyles.activeLabel}>Active</Text>
        <Switch
          value={flag.enabled}
          onValueChange={handleToggleEnabled}
          thumbColor={flag.enabled ? COLORS.amber : COLORS.dimmed}
          trackColor={{ true: `${COLORS.amber}55`, false: COLORS.border }}
        />
      </View>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  dimmed: {
    opacity: 0.5,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    padding: 4,
  },
  label: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  key: {
    color: COLORS.accent,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  description: {
    color: COLORS.dimmed,
    fontSize: 12,
    lineHeight: 17,
  },
  valueRow: {
    marginTop: 6,
  },
  valueInput: {
    backgroundColor: COLORS.background,
    color: COLORS.text,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputDisabled: {
    opacity: 0.4,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  chipText: {
    color: COLORS.dimmed,
    fontSize: 12,
  },
  chipTextActive: {
    color: '#000000',
    fontWeight: '600',
  },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  activeLabel: {
    color: '#FFA500',
    fontSize: 13,
    fontWeight: '600',
  },
});

function AddEditForm({
  editing,
  onDone,
}: {
  editing: DynamicFlag | null;
  onDone: () => void;
}) {
  const [key, setKey] = useState(editing?.key ?? '');
  const [label, setLabel] = useState(editing?.label ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [valueType, setValueType] = useState<ValueType>(editing?.type ?? 'boolean');
  const [defaultValue, setDefaultValue] = useState<any>(editing?.defaultValue ?? true);
  const [category, setCategory] = useState<Category>(
    (editing?.category as Category) ?? 'Security'
  );
  const [activeOnSave, setActiveOnSave] = useState(editing?.enabled ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleTypeChange = (t: ValueType) => {
    setValueType(t);
    setDefaultValue(t === 'boolean' ? true : t === 'number' ? 0 : '');
  };

  const handleSubmit = async () => {
    setError('');
    if (!key.trim() || !label.trim() || !description.trim()) {
      setError('Key, label, and description are required');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await Registry.updateFlag(editing.id, {
          label,
          description,
          type: valueType,
          defaultValue,
          value: defaultValue,
          category,
          enabled: activeOnSave,
        });
      } else {
        await Registry.addFeatureFlag({
          key: key.trim().replace(/\s/g, ''),
          label,
          description,
          type: valueType,
          defaultValue,
          value: defaultValue,
          enabled: activeOnSave,
          category,
        });
      }
      Alert.alert(
        'Success',
        editing ? 'Flag updated on Firebase' : 'Flag added to all devices',
        [{ text: 'OK', onPress: onDone }]
      );
    } catch (e: any) {
      setError(e?.message ?? 'Error saving flag');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={formStyles.container} contentContainerStyle={formStyles.content}>
      <Text style={formStyles.fieldLabel}>Flag Key *</Text>
      <TextInput
        style={[formStyles.input, !!editing && formStyles.inputDisabled]}
        value={key}
        onChangeText={(t) => setKey(t.replace(/\s/g, ''))}
        placeholder="camelCaseKey"
        placeholderTextColor={COLORS.dimmed}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!editing}
        selectionColor={COLORS.accent}
      />

      <Text style={formStyles.fieldLabel}>Display Label *</Text>
      <TextInput
        style={formStyles.input}
        value={label}
        onChangeText={setLabel}
        placeholder="Human Readable Name"
        placeholderTextColor={COLORS.dimmed}
        selectionColor={COLORS.accent}
      />

      <Text style={formStyles.fieldLabel}>Description *</Text>
      <TextInput
        style={[formStyles.input, { minHeight: 70 }]}
        value={description}
        onChangeText={setDescription}
        placeholder="What does this flag control?"
        placeholderTextColor={COLORS.dimmed}
        multiline
        selectionColor={COLORS.accent}
      />

      <Text style={formStyles.fieldLabel}>Value Type</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {VALUE_TYPES.map((t) => (
          <Pressable
            key={t}
            onPress={() => handleTypeChange(t)}
            style={[formStyles.chip, valueType === t && formStyles.chipActive]}
          >
            <Text style={[formStyles.chipText, valueType === t && formStyles.chipTextActive]}>
              {t}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={formStyles.fieldLabel}>Default Value</Text>
      {valueType === 'boolean' ? (
        <View style={formStyles.boolRow}>
          {[true, false].map((v) => (
            <Pressable
              key={String(v)}
              onPress={() => setDefaultValue(v)}
              style={[formStyles.chip, defaultValue === v && formStyles.chipActive]}
            >
              <Text style={[formStyles.chipText, defaultValue === v && formStyles.chipTextActive]}>
                {v ? 'TRUE' : 'FALSE'}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <TextInput
          style={formStyles.input}
          value={String(defaultValue)}
          onChangeText={(t) => setDefaultValue(valueType === 'number' ? parseFloat(t) || 0 : t)}
          keyboardType={valueType === 'number' ? 'numeric' : 'default'}
          placeholderTextColor={COLORS.dimmed}
          selectionColor={COLORS.accent}
        />
      )}

      <Text style={formStyles.fieldLabel}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {CATEGORIES.map((c) => {
          const color = CATEGORY_COLORS[c];
          const active = category === c;
          return (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={[
                formStyles.chip,
                { borderColor: color },
                active && { backgroundColor: color },
              ]}
            >
              <Text style={[formStyles.chipText, { color: active ? '#000' : color }]}>{c}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={formStyles.activeRow}>
        <Text style={formStyles.activeLabel}>Active on Save</Text>
        <Switch
          value={activeOnSave}
          onValueChange={setActiveOnSave}
          thumbColor={activeOnSave ? COLORS.accent : COLORS.dimmed}
          trackColor={{ true: `${COLORS.accent}55`, false: COLORS.border }}
        />
      </View>

      {!!error && <View style={formStyles.errorBox}><Text style={formStyles.errorText}>{error}</Text></View>}

      <Pressable onPress={handleSubmit} style={formStyles.submitBtn} disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#000" />
        ) : (
          <Text style={formStyles.submitText}>
            {editing ? 'Save Changes to Firebase' : 'Add Feature to All Devices'}
          </Text>
        )}
      </Pressable>

      <Pressable onPress={onDone} style={formStyles.cancelBtn}>
        <Text style={formStyles.cancelText}>Cancel</Text>
      </Pressable>
    </ScrollView>
  );
}

const formStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, paddingBottom: 40 },
  fieldLabel: { color: COLORS.dimmed, fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    backgroundColor: COLORS.card,
    color: COLORS.text,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 4,
  },
  inputDisabled: { opacity: 0.5 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  chipText: { color: COLORS.dimmed, fontSize: 13, fontWeight: '500' },
  chipTextActive: { color: '#000000', fontWeight: '700' },
  boolRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  activeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, marginBottom: 4 },
  activeLabel: { color: COLORS.text, fontSize: 14, fontWeight: '500' },
  errorBox: { backgroundColor: 'rgba(255,68,68,0.12)', borderRadius: 10, padding: 12, marginTop: 12, borderWidth: 1, borderColor: `${COLORS.error}44` },
  errorText: { color: COLORS.error, fontSize: 13 },
  submitBtn: { backgroundColor: COLORS.accent, borderRadius: 12, paddingVertical: 16, alignItems: 'center', marginTop: 20 },
  submitText: { color: '#000', fontWeight: '700', fontSize: 15 },
  cancelBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  cancelText: { color: COLORS.dimmed, fontSize: 14 },
});

export default function AdminScreen() {
  const insets = useSafeAreaInsets();
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<'features' | 'add'>('features');
  const [flags, setFlags] = useState<DynamicFlag[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'All' | Category>('All');
  const [editing, setEditing] = useState<DynamicFlag | null>(null);
  const { allFlags } = useFeatureRegistry();

  useEffect(() => {
    if (authenticated) {
      loadFlags();
      Registry.seedDefaultFlags().catch(() => {});
    }
  }, [authenticated]);

  useEffect(() => {
    if (authenticated) {
      setFlags(allFlags);
    }
  }, [allFlags, authenticated]);

  async function loadFlags() {
    setLoading(true);
    try {
      const f = await Registry.getAllFlags();
      setFlags(f);
    } catch {
      setFlags(allFlags);
    } finally {
      setLoading(false);
    }
  }

  const handleWipe = () => {
    Alert.alert('WIPE ALL DEVICES', 'This will immediately lock out every connected device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'WIPE',
        style: 'destructive',
        onPress: async () => {
          const flag = flags.find((f) => f.key === 'isAppEnabled');
          if (flag) {
            await Registry.updateFlagValue(flag.id, false);
          }
        },
      },
    ]);
  };

  const handleEdit = (flag: DynamicFlag) => {
    setEditing(flag);
    setActiveTab('add');
  };

  const handleFormDone = () => {
    setEditing(null);
    setActiveTab('features');
    loadFlags();
  };

  const filteredFlags = filter === 'All' ? flags : flags.filter((f) => f.category === filter);

  if (!authenticated) {
    return <PinGate onSuccess={() => setAuthenticated(true)} />;
  }

  return (
    <View style={[adminStyles.container, { paddingTop: insets.top }]}>
      <View style={adminStyles.header}>
        <Pressable onPress={() => router.back()} style={adminStyles.backBtn}>
          <Feather name="arrow-left" size={20} color={COLORS.text} />
        </Pressable>
        <Text style={adminStyles.title}>Admin Panel</Text>
        <View style={{ width: 36 }} />
      </View>

      <Pressable onPress={handleWipe} style={adminStyles.wipeBar}>
        <Feather name="zap" size={14} color="#fff" />
        <Text style={adminStyles.wipeText}>WIPE — Lock All Devices</Text>
        <Feather name="zap" size={14} color="#fff" />
      </Pressable>

      <View style={adminStyles.tabs}>
        <Pressable
          onPress={() => { setEditing(null); setActiveTab('features'); }}
          style={[adminStyles.tab, activeTab === 'features' && adminStyles.tabActive]}
        >
          <Text style={[adminStyles.tabText, activeTab === 'features' && adminStyles.tabTextActive]}>
            Features ({flags.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('add')}
          style={[adminStyles.tab, activeTab === 'add' && adminStyles.tabActive]}
        >
          <Text style={[adminStyles.tabText, activeTab === 'add' && adminStyles.tabTextActive]}>
            {editing ? 'Edit' : '+ Add New'}
          </Text>
        </Pressable>
      </View>

      {activeTab === 'features' ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={adminStyles.filterRow}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setFilter(cat as any)}
                style={[
                  adminStyles.filterChip,
                  filter === cat && adminStyles.filterChipActive,
                  cat !== 'All' && { borderColor: CATEGORY_COLORS[cat as Category] },
                ]}
              >
                <Text
                  style={[
                    adminStyles.filterChipText,
                    filter === cat && adminStyles.filterChipTextActive,
                    cat !== 'All' && filter === cat && { color: '#000' },
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {loading ? (
            <View style={adminStyles.center}>
              <ActivityIndicator color={COLORS.accent} />
            </View>
          ) : (
            <FlatList
              data={filteredFlags}
              keyExtractor={(f) => f.id}
              renderItem={({ item }) => (
                <FlagCard flag={item} onEdit={handleEdit} onRefresh={loadFlags} />
              )}
              contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
              ListEmptyComponent={
                <View style={adminStyles.center}>
                  <Text style={adminStyles.emptyText}>No flags yet. Add one!</Text>
                </View>
              }
            />
          )}
        </>
      ) : (
        <AddEditForm editing={editing} onDone={handleFormDone} />
      )}
    </View>
  );
}

const adminStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: { padding: 8 },
  title: { color: COLORS.text, fontSize: 17, fontWeight: '700' },
  wipeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.error,
    paddingVertical: 10,
  },
  wipeText: { color: '#fff', fontWeight: '700', fontSize: 13, letterSpacing: 1 },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: COLORS.accent },
  tabText: { color: COLORS.dimmed, fontSize: 14, fontWeight: '500' },
  tabTextActive: { color: COLORS.accent, fontWeight: '700' },
  filterRow: { paddingVertical: 10, flexGrow: 0 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.accent },
  filterChipText: { color: COLORS.dimmed, fontSize: 12, fontWeight: '500' },
  filterChipTextActive: { fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyText: { color: COLORS.dimmed, fontSize: 14 },
});
