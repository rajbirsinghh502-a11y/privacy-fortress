import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';

import { ADMIN_PIN, COLORS } from '@/constants';
import { useFeatureRegistry } from '@/hooks/useFeatureRegistry';
import * as Registry from '@/services/featureRegistry';
import * as DeviceIdentity from '@/services/deviceIdentity';
import { DynamicFlag } from '@/types';
import { PairedDevice } from '@/services/deviceIdentity';

// ─── Constants ────────────────────────────────────────────────────────────────
const CATEGORIES = ['Security', 'Chat', 'UI', 'Media', 'Admin', 'Experimental'] as const;
type Category = (typeof CATEGORIES)[number];
const VALUE_TYPES = ['boolean', 'number', 'string', 'select'] as const;
type ValueType = (typeof VALUE_TYPES)[number];

const CATEGORY_COLORS: Record<Category, string> = {
  Security: '#FF4444',
  Chat: COLORS.accent,
  UI: '#4488FF',
  Media: '#FF8800',
  Admin: '#FF44FF',
  Experimental: '#888888',
};

// ─── PIN Gate ─────────────────────────────────────────────────────────────────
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
    <View style={pin_s.container}>
      <Feather name="shield" size={48} color={COLORS.accent} />
      <Text style={pin_s.title}>Admin Access</Text>
      <TextInput
        style={pin_s.input}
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
      {!!error && <Text style={pin_s.error}>{error}</Text>}
      <Pressable onPress={handleSubmit} style={pin_s.btn}>
        <Text style={pin_s.btnText}>Enter</Text>
      </Pressable>
    </View>
  );
}

const pin_s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 32,
  },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '700', marginBottom: 8 },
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
  error: { color: COLORS.error, fontSize: 13, fontWeight: '500' },
  btn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  btnText: { color: '#000000', fontWeight: '700', fontSize: 16 },
});

// ─── Device Card ──────────────────────────────────────────────────────────────
function DeviceCard({
  device,
  onRefresh,
}: {
  device: PairedDevice;
  onRefresh: () => void;
}) {
  const [busy, setBusy] = useState(false);

  const lastSeenStr = device.lastSeen
    ? new Date(device.lastSeen).toLocaleString()
    : 'Never';

  const handleStealth = async (val: boolean) => {
    setBusy(true);
    try {
      await DeviceIdentity.setStealthMode(device.deviceId, val);
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleForceLock = async () => {
    setBusy(true);
    try {
      await DeviceIdentity.setForceLocked(device.deviceId, true);
      setTimeout(() => {
        DeviceIdentity.setForceLocked(device.deviceId, false).catch(() => {});
      }, 3000);
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = () => {
    Alert.alert('Remove Device', `Remove "${device.label}" from paired devices?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await DeviceIdentity.removePairedDevice(device.deviceId);
          onRefresh();
        },
      },
    ]);
  };

  return (
    <View style={dev_s.card}>
      <View style={dev_s.header}>
        <View style={dev_s.headerLeft}>
          <View style={[dev_s.statusDot, { backgroundColor: device.stealthMode ? '#FF8800' : COLORS.accent }]} />
          <View>
            <Text style={dev_s.label}>{device.label}</Text>
            <Text style={dev_s.deviceId}>{device.deviceId}</Text>
          </View>
        </View>
        <Pressable onPress={handleRemove} style={dev_s.removeBtn}>
          <Feather name="x" size={16} color={COLORS.error} />
        </Pressable>
      </View>

      <Text style={dev_s.lastSeen}>Last seen: {lastSeenStr}</Text>

      {/* Stealth Mode toggle */}
      <View style={dev_s.row}>
        <View style={dev_s.rowLeft}>
          <Feather name="eye-off" size={16} color={device.stealthMode ? '#FF8800' : COLORS.dimmed} />
          <View>
            <Text style={[dev_s.rowLabel, device.stealthMode && { color: '#FF8800' }]}>
              Stealth Mode
            </Text>
            <Text style={dev_s.rowHint}>
              {device.stealthMode
                ? 'Corner tap disabled — shows clock only'
                : 'Normal operation'}
            </Text>
          </View>
        </View>
        <Switch
          value={device.stealthMode}
          onValueChange={handleStealth}
          disabled={busy}
          thumbColor={device.stealthMode ? '#FF8800' : COLORS.dimmed}
          trackColor={{ true: 'rgba(255,136,0,0.4)', false: COLORS.border }}
        />
      </View>

      {/* Force Lock button */}
      <Pressable
        onPress={handleForceLock}
        disabled={busy}
        style={[dev_s.lockBtn, device.forceLocked && dev_s.lockBtnActive]}
      >
        {busy ? (
          <ActivityIndicator size="small" color={COLORS.error} />
        ) : (
          <>
            <Feather name="zap" size={14} color={COLORS.error} />
            <Text style={dev_s.lockBtnText}>Force Lock Now</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

const dev_s = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  label: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  deviceId: { color: COLORS.dimmed, fontSize: 11, fontFamily: 'monospace', marginTop: 2 },
  lastSeen: { color: COLORS.dimmed, fontSize: 11 },
  removeBtn: { padding: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  rowLabel: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  rowHint: { color: COLORS.dimmed, fontSize: 11, marginTop: 2 },
  lockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,68,68,0.08)',
    borderRadius: 10,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,68,68,0.2)',
  },
  lockBtnActive: { backgroundColor: 'rgba(255,68,68,0.2)' },
  lockBtnText: { color: COLORS.error, fontWeight: '600', fontSize: 13 },
});

// ─── Flag Card ────────────────────────────────────────────────────────────────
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
    <View style={[flag_s.card, !flag.enabled && flag_s.dimmed]}>
      <View style={flag_s.top}>
        <View style={[flag_s.badge, { backgroundColor: `${catColor}22` }]}>
          <Text style={[flag_s.badgeText, { color: catColor }]}>{flag.category}</Text>
        </View>
        <View style={flag_s.actions}>
          <Pressable onPress={() => onEdit(flag)} style={flag_s.actionBtn}>
            <Feather name="edit-2" size={14} color={COLORS.dimmed} />
          </Pressable>
          <Pressable onPress={handleDelete} style={flag_s.actionBtn}>
            <Feather name="trash-2" size={14} color={COLORS.error} />
          </Pressable>
        </View>
      </View>
      <Text style={flag_s.label}>{flag.label}</Text>
      <Text style={flag_s.key}>{flag.key}</Text>
      <Text style={flag_s.description}>{flag.description}</Text>

      <View style={flag_s.valueRow}>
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
            style={[flag_s.valueInput, !flag.enabled && flag_s.inputDisabled]}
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
            style={[flag_s.valueInput, !flag.enabled && flag_s.inputDisabled]}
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
                style={[flag_s.chip, flag.value === opt && flag_s.chipActive]}
              >
                <Text
                  style={[flag_s.chipText, flag.value === opt && flag_s.chipTextActive]}
                >
                  {opt}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      <View style={flag_s.activeRow}>
        <Text style={flag_s.activeLabel}>Active</Text>
        <Switch
          value={flag.enabled}
          onValueChange={handleToggleEnabled}
          thumbColor={flag.enabled ? '#FFA500' : COLORS.dimmed}
          trackColor={{ true: 'rgba(255,165,0,0.4)', false: COLORS.border }}
        />
      </View>
    </View>
  );
}

const flag_s = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  dimmed: { opacity: 0.5 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: { padding: 4 },
  label: { color: COLORS.text, fontSize: 15, fontWeight: '700', marginTop: 4 },
  key: { color: COLORS.accent, fontSize: 11, fontFamily: 'monospace' },
  description: { color: COLORS.dimmed, fontSize: 12, lineHeight: 17 },
  valueRow: { marginTop: 6 },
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
  inputDisabled: { opacity: 0.4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  chipText: { color: COLORS.dimmed, fontSize: 12 },
  chipTextActive: { color: '#000000', fontWeight: '600' },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  activeLabel: { color: '#FFA500', fontSize: 13, fontWeight: '600' },
});

// ─── Add/Edit Form ─────────────────────────────────────────────────────────────
function AddEditForm({ editing, onDone }: { editing: DynamicFlag | null; onDone: () => void }) {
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
    <ScrollView style={form_s.container} contentContainerStyle={form_s.content}>
      <Text style={form_s.fieldLabel}>Flag Key *</Text>
      <TextInput
        style={[form_s.input, !!editing && form_s.inputDisabled]}
        value={key}
        onChangeText={(t) => setKey(t.replace(/\s/g, ''))}
        placeholder="camelCaseKey"
        placeholderTextColor={COLORS.dimmed}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!editing}
        selectionColor={COLORS.accent}
      />
      <Text style={form_s.fieldLabel}>Display Label *</Text>
      <TextInput
        style={form_s.input}
        value={label}
        onChangeText={setLabel}
        placeholder="Human Readable Name"
        placeholderTextColor={COLORS.dimmed}
        selectionColor={COLORS.accent}
      />
      <Text style={form_s.fieldLabel}>Description *</Text>
      <TextInput
        style={[form_s.input, { minHeight: 70 }]}
        value={description}
        onChangeText={setDescription}
        placeholder="What does this flag control?"
        placeholderTextColor={COLORS.dimmed}
        multiline
        selectionColor={COLORS.accent}
      />
      <Text style={form_s.fieldLabel}>Value Type</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {VALUE_TYPES.map((t) => (
          <Pressable
            key={t}
            onPress={() => handleTypeChange(t)}
            style={[form_s.chip, valueType === t && form_s.chipActive]}
          >
            <Text style={[form_s.chipText, valueType === t && form_s.chipTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <Text style={form_s.fieldLabel}>Default Value</Text>
      {valueType === 'boolean' ? (
        <View style={form_s.boolRow}>
          {([true, false] as const).map((v) => (
            <Pressable
              key={String(v)}
              onPress={() => setDefaultValue(v)}
              style={[form_s.chip, defaultValue === v && form_s.chipActive]}
            >
              <Text style={[form_s.chipText, defaultValue === v && form_s.chipTextActive]}>
                {v ? 'TRUE' : 'FALSE'}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <TextInput
          style={form_s.input}
          value={String(defaultValue)}
          onChangeText={(t) => setDefaultValue(valueType === 'number' ? parseFloat(t) || 0 : t)}
          keyboardType={valueType === 'number' ? 'numeric' : 'default'}
          placeholderTextColor={COLORS.dimmed}
          selectionColor={COLORS.accent}
        />
      )}
      <Text style={form_s.fieldLabel}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {CATEGORIES.map((c) => {
          const color = CATEGORY_COLORS[c];
          const active = category === c;
          return (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={[form_s.chip, { borderColor: color }, active && { backgroundColor: color }]}
            >
              <Text style={[form_s.chipText, { color: active ? '#000' : color }]}>{c}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={form_s.activeRow}>
        <Text style={form_s.activeLabel}>Active on Save</Text>
        <Switch
          value={activeOnSave}
          onValueChange={setActiveOnSave}
          thumbColor={activeOnSave ? COLORS.accent : COLORS.dimmed}
          trackColor={{ true: `${COLORS.accent}55`, false: COLORS.border }}
        />
      </View>
      {!!error && (
        <View style={form_s.errorBox}>
          <Text style={form_s.errorText}>{error}</Text>
        </View>
      )}
      <Pressable onPress={handleSubmit} style={form_s.submitBtn} disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#000" />
        ) : (
          <Text style={form_s.submitText}>
            {editing ? 'Save Changes to Firebase' : 'Add Feature to All Devices'}
          </Text>
        )}
      </Pressable>
      <Pressable onPress={onDone} style={form_s.cancelBtn}>
        <Text style={form_s.cancelText}>Cancel</Text>
      </Pressable>
    </ScrollView>
  );
}

const form_s = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, paddingBottom: 40 },
  fieldLabel: {
    color: COLORS.dimmed,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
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
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 4,
  },
  activeLabel: { color: COLORS.text, fontSize: 14, fontWeight: '500' },
  errorBox: {
    backgroundColor: 'rgba(255,68,68,0.12)',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: `${COLORS.error}44`,
  },
  errorText: { color: COLORS.error, fontSize: 13 },
  submitBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  submitText: { color: '#000', fontWeight: '700', fontSize: 15 },
  cancelBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  cancelText: { color: COLORS.dimmed, fontSize: 14 },
});

// ─── Main Admin Screen ────────────────────────────────────────────────────────
type Tab = 'features' | 'devices' | 'add';

export default function AdminScreen() {
  const insets = useSafeAreaInsets();
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('features');
  const [flags, setFlags] = useState<DynamicFlag[]>([]);
  const [devices, setDevices] = useState<PairedDevice[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'All' | Category>('All');
  const [editing, setEditing] = useState<DynamicFlag | null>(null);
  const { allFlags } = useFeatureRegistry();

  useEffect(() => {
    if (authenticated) {
      loadFlags();
      loadDevices();
      Registry.seedDefaultFlags().catch(() => {});
    }
  }, [authenticated]);

  useEffect(() => {
    if (authenticated) setFlags(allFlags);
  }, [allFlags, authenticated]);

  const loadFlags = useCallback(async () => {
    setLoading(true);
    try {
      const f = await Registry.getAllFlags();
      setFlags(f);
    } catch {
      setFlags(allFlags);
    } finally {
      setLoading(false);
    }
  }, [allFlags]);

  const loadDevices = useCallback(async () => {
    const d = await DeviceIdentity.getAllPairedDevices();
    setDevices(d);
  }, []);

  const handleGlobalWipe = () => {
    Alert.alert(
      'WIPE ALL DEVICES',
      'This immediately locks out every connected device. The isAppEnabled flag will be set to false.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'WIPE',
          style: 'destructive',
          onPress: async () => {
            const flag = flags.find((f) => f.key === 'isAppEnabled');
            if (flag) await Registry.updateFlagValue(flag.id, false);
          },
        },
      ]
    );
  };

  const handleLockAll = () => {
    Alert.alert('Lock All Devices', 'Force-lock all paired devices back to clock screen?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Lock All',
        style: 'destructive',
        onPress: async () => {
          await DeviceIdentity.lockAllDevices();
          setTimeout(() => DeviceIdentity.unlockAllDevices().catch(() => {}), 3000);
          loadDevices();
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
    <View style={[admin_s.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={admin_s.header}>
        <Pressable onPress={() => router.back()} style={admin_s.backBtn}>
          <Feather name="arrow-left" size={20} color={COLORS.text} />
        </Pressable>
        <Text style={admin_s.title}>Admin Panel</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Global Wipe bar */}
      <Pressable onPress={handleGlobalWipe} style={admin_s.wipeBar}>
        <Feather name="zap" size={13} color="#fff" />
        <Text style={admin_s.wipeText}>KILL SWITCH — Disable All Devices</Text>
        <Feather name="zap" size={13} color="#fff" />
      </Pressable>

      {/* Tabs */}
      <View style={admin_s.tabs}>
        {([
          { key: 'features', label: `Features (${flags.length})` },
          { key: 'devices', label: `Devices (${devices.length})` },
          { key: 'add', label: editing ? '✏ Edit' : '+ Add' },
        ] as const).map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => {
              if (tab.key !== 'add') setEditing(null);
              setActiveTab(tab.key);
            }}
            style={[admin_s.tab, activeTab === tab.key && admin_s.tabActive]}
          >
            <Text style={[admin_s.tabText, activeTab === tab.key && admin_s.tabTextActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Features tab */}
      {activeTab === 'features' && (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={admin_s.filterRow}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          >
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setFilter(cat as any)}
                style={[
                  admin_s.filterChip,
                  filter === cat && admin_s.filterChipActive,
                  cat !== 'All' && { borderColor: CATEGORY_COLORS[cat as Category] },
                ]}
              >
                <Text
                  style={[
                    admin_s.filterChipText,
                    filter === cat && admin_s.filterChipTextActive,
                    cat !== 'All' && filter === cat && { color: '#000' },
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {loading ? (
            <View style={admin_s.center}>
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
                <View style={admin_s.center}>
                  <Text style={admin_s.emptyText}>No flags yet. Add one!</Text>
                </View>
              }
            />
          )}
        </>
      )}

      {/* Devices tab */}
      {activeTab === 'devices' && (
        <View style={{ flex: 1 }}>
          {/* Lock All / Stealth All controls */}
          <View style={admin_s.deviceControls}>
            <Pressable onPress={handleLockAll} style={admin_s.deviceControlBtn}>
              <Feather name="lock" size={14} color={COLORS.error} />
              <Text style={admin_s.deviceControlText}>Lock All</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                await Promise.all(
                  devices.map((d) => DeviceIdentity.setStealthMode(d.deviceId, true))
                );
                loadDevices();
              }}
              style={[admin_s.deviceControlBtn, { borderColor: '#FF8800' }]}
            >
              <Feather name="eye-off" size={14} color="#FF8800" />
              <Text style={[admin_s.deviceControlText, { color: '#FF8800' }]}>Stealth All</Text>
            </Pressable>
            <Pressable
              onPress={async () => {
                await Promise.all([
                  ...devices.map((d) => DeviceIdentity.setStealthMode(d.deviceId, false)),
                  ...devices.map((d) => DeviceIdentity.setForceLocked(d.deviceId, false)),
                ]);
                loadDevices();
              }}
              style={[admin_s.deviceControlBtn, { borderColor: COLORS.accent }]}
            >
              <Feather name="unlock" size={14} color={COLORS.accent} />
              <Text style={[admin_s.deviceControlText, { color: COLORS.accent }]}>Unlock All</Text>
            </Pressable>
          </View>

          <FlatList
            data={devices}
            keyExtractor={(d) => d.deviceId}
            renderItem={({ item }) => <DeviceCard device={item} onRefresh={loadDevices} />}
            contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
            onRefresh={loadDevices}
            refreshing={loading}
            ListEmptyComponent={
              <View style={admin_s.center}>
                <Feather name="smartphone" size={40} color={COLORS.border} />
                <Text style={admin_s.emptyText}>No paired devices yet.</Text>
                <Text style={[admin_s.emptyText, { fontSize: 12, marginTop: 4 }]}>
                  Devices appear here automatically when they open the app with Firebase configured.
                </Text>
              </View>
            }
          />
        </View>
      )}

      {/* Add/Edit tab */}
      {activeTab === 'add' && <AddEditForm editing={editing} onDone={handleFormDone} />}
    </View>
  );
}

const admin_s = StyleSheet.create({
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
  wipeText: { color: '#fff', fontWeight: '700', fontSize: 12, letterSpacing: 1 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.border },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: COLORS.accent },
  tabText: { color: COLORS.dimmed, fontSize: 13, fontWeight: '500' },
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
  deviceControls: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  deviceControlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: `${COLORS.error}55`,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  deviceControlText: { color: COLORS.error, fontSize: 12, fontWeight: '600' },
  center: { alignItems: 'center', justifyContent: 'center', padding: 40, gap: 8 },
  emptyText: { color: COLORS.dimmed, fontSize: 14, textAlign: 'center' },
});
