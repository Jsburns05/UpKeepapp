// app/(drawer)/work-order/new.tsx
import { Stack, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

import type { Customer } from "../../../src/data/customers";
import { loadCustomers } from "../../../src/storage/customers";
import { createWorkOrder } from "../../../src/storage/workOrders";

import { colors } from "../../../src/theme/colors";
import { PAGE_PAD, gridStylesWithCols, ui } from "../../../src/theme/ui";

/** ---------------- helpers ---------------- */
function clean(v: any) {
  return String(v ?? "").trim();
}

function isoFromYYYYMMDD(s: string): string | undefined {
  const v = clean(s);
  if (!v) return undefined;

  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return undefined;

  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(d)) return undefined;

  const dt = new Date(y, mo - 1, d, 0, 0, 0, 0); // local midnight
  if (Number.isNaN(dt.getTime())) return undefined;

  return dt.toISOString();
}

function numFromText(v: string): number | undefined {
  const s = clean(v).replace(/[^0-9.]/g, "");
  if (!s) return undefined;
  const n = Number(s);
  if (!Number.isFinite(n)) return undefined;
  return n;
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        gap: 10,
      }}
    >
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: "900" }}>{title}</Text>
      {children}
    </View>
  );
}

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.label}>{label}</Text>
      {children}
      {!!hint && <Text style={{ color: colors.mutedText, fontSize: 12 }}>{hint}</Text>}
    </View>
  );
}

export default function NewWorkOrder() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [title, setTitle] = useState("");

  // Customer selection (saved customer)
  const [customerId, setCustomerId] = useState<string | undefined>(undefined);
  const [customerName, setCustomerName] = useState("");

  // ✅ miles
  const [mileageText, setMileageText] = useState("");

  const [scheduled, setScheduled] = useState(""); // YYYY-MM-DD
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Picker modal state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const canSave = useMemo(() => clean(title).length > 0 && !saving, [title, saving]);

  const isWide = width >= 768; // tablet+
  const fieldGrid = useMemo(() => gridStylesWithCols(isWide ? 2 : 1, 12), [isWide]);

  const openPicker = useCallback(async () => {
    setPickerOpen(true);
    setPickerQuery("");
    setLoadingCustomers(true);
    try {
      const all = await loadCustomers();
      setCustomers(all);
    } finally {
      setLoadingCustomers(false);
    }
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = clean(pickerQuery).toLowerCase();
    if (!q) return customers;

    return customers.filter((c) => {
      const name = (c.name ?? "").toLowerCase();
      const phone = (c.phone ?? "").toLowerCase();
      const email = (c.email ?? "").toLowerCase();
      return name.includes(q) || phone.includes(q) || email.includes(q);
    });
  }, [customers, pickerQuery]);

  function clearCustomer() {
    setCustomerId(undefined);
    setCustomerName("");
  }

  async function onSave() {
    const t = clean(title);
    if (!t) {
      Alert.alert("Title required", "Please enter a work order title.");
      return;
    }

    const scheduledFor = isoFromYYYYMMDD(scheduled);
    if (clean(scheduled) && !scheduledFor) {
      Alert.alert("Date format", "Use YYYY-MM-DD (example: 2026-02-11).");
      return;
    }

    // ✅ miles validation (optional)
    const mileage = numFromText(mileageText);
    if (clean(mileageText) && mileage === undefined) {
      Alert.alert("Miles format", "Enter a number (example: 12.5).");
      return;
    }

    try {
      setSaving(true);

      await createWorkOrder({
        title: t,

        customerId,
        customerName: clean(customerName) || undefined,

        // ✅ dashboard already reads this
        mileage,

        scheduledFor,
        notes: clean(notes) || undefined,
      } as any);

      router.back();
    } catch (e: any) {
      Alert.alert("Save failed", e?.message ?? "Unknown error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[ui.page, ui.pageWeb, { gap: 12, paddingBottom: PAGE_PAD + 40 }]}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: "New Work Order" }} />

      <Card title="Work Order">
        <Field label="Title *">
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g., Replace kitchen faucet"
            placeholderTextColor={colors.mutedText}
            style={ui.input}
          />
        </Field>
      </Card>

      <Card title="Details">
        <View style={fieldGrid.container}>
          <View style={fieldGrid.item}>
            <Field label="Customer">
              <Pressable
                onPress={openPicker}
                style={({ pressed }) => ({
                  padding: 12,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: pressed ? colors.cardPressed : colors.card,
                })}
              >
                <Text
                  style={{
                    color: customerName ? colors.text : colors.mutedText,
                    fontWeight: "800",
                  }}
                  numberOfLines={1}
                >
                  {customerName ? customerName : "Select a saved customer (optional)"}
                </Text>
              </Pressable>

              {!!customerName ? (
                <View style={{ flexDirection: "row", gap: 14, marginTop: 8 }}>
                  <Pressable onPress={clearCustomer} hitSlop={10}>
                    <Text style={{ color: colors.danger, fontWeight: "800" }}>Clear</Text>
                  </Pressable>

                  <Pressable onPress={() => router.push("/(drawer)/add-customer")} hitSlop={10}>
                    <Text style={{ color: colors.brand, fontWeight: "800" }}>Add new customer</Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable onPress={() => router.push("/(drawer)/add-customer")} hitSlop={10} style={{ marginTop: 8 }}>
                  <Text style={{ color: colors.brand, fontWeight: "800" }}>+ Add new customer</Text>
                </Pressable>
              )}
            </Field>
          </View>

          <View style={fieldGrid.item}>
            <Field label="Miles" hint="Used for dashboard mileage totals.">
              <TextInput
                value={mileageText}
                onChangeText={setMileageText}
                placeholder="e.g., 12.5"
                placeholderTextColor={colors.mutedText}
                keyboardType="decimal-pad"
                style={ui.input}
              />
            </Field>
          </View>

          <View style={fieldGrid.item}>
            <Field label="Scheduled (YYYY-MM-DD)">
              <TextInput
                value={scheduled}
                onChangeText={setScheduled}
                placeholder="2026-02-11"
                placeholderTextColor={colors.mutedText}
                autoCapitalize="none"
                style={ui.input}
              />
            </Field>
          </View>

          <View style={fieldGrid.item}>
            <Field label="Notes">
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Optional"
                placeholderTextColor={colors.mutedText}
                multiline
                style={[ui.input, { minHeight: 110, textAlignVertical: "top" }]}
              />
            </Field>
          </View>
        </View>
      </Card>

      <View style={fieldGrid.container}>
        <View style={fieldGrid.item}>
          <Pressable onPress={() => router.back()} style={[ui.buttonGhost, { width: "100%" }]}>
            <Text style={ui.buttonGhostText}>Cancel</Text>
          </Pressable>
        </View>

        <View style={fieldGrid.item}>
          <Pressable
            onPress={onSave}
            disabled={!canSave}
            style={[ui.buttonPrimary, { width: "100%", opacity: canSave ? 1 : 0.55 }]}
          >
            <Text style={ui.buttonPrimaryText}>{saving ? "Saving..." : "Save"}</Text>
          </Pressable>
        </View>
      </View>

      {/* -------- Customer Picker Modal -------- */}
      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={[ui.page, { paddingTop: 16, gap: 12 }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: colors.text, fontSize: 18, fontWeight: "900" }}>Select Customer</Text>
              <Pressable onPress={() => setPickerOpen(false)} hitSlop={10}>
                <Text style={{ color: colors.brand, fontWeight: "900" }}>Done</Text>
              </Pressable>
            </View>

            <TextInput
              value={pickerQuery}
              onChangeText={setPickerQuery}
              placeholder="Search name, phone, email…"
              placeholderTextColor={colors.mutedText}
              style={ui.input}
            />

            <Pressable
              onPress={() => {
                setPickerOpen(false);
                router.push("/(drawer)/add-customer");
              }}
              style={({ pressed }) => ({
                paddingVertical: 12,
                borderRadius: 12,
                alignItems: "center",
                backgroundColor: pressed ? colors.brandPressed : colors.brand,
              })}
            >
              <Text style={{ color: colors.onBrand, fontWeight: "900" }}>+ Add Customer</Text>
            </Pressable>

            <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 24 }}>
              {loadingCustomers ? (
                <Text style={{ color: colors.mutedText }}>Loading customers…</Text>
              ) : filteredCustomers.length === 0 ? (
                <Text style={{ color: colors.mutedText }}>No customers found.</Text>
              ) : (
                filteredCustomers.map((c) => {
                  const subtitle = [c.phone, c.email].filter(Boolean).join(" • ");
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => {
                        setCustomerId(c.id);
                        setCustomerName(c.name);
                        setPickerOpen(false);
                      }}
                      style={({ pressed }) => ({
                        padding: 12,
                        borderRadius: 14,
                        backgroundColor: pressed ? colors.cardPressed : colors.card,
                        borderWidth: 1,
                        borderColor: colors.border,
                        gap: 4,
                      })}
                    >
                      <Text style={{ color: colors.text, fontWeight: "900" }} numberOfLines={1}>
                        {c.name}
                      </Text>
                      {!!subtitle && <Text style={{ color: colors.mutedText }}>{subtitle}</Text>}
                    </Pressable>
                  );
                })
              )}
            </ScrollView>

            {!!customerName && (
              <Pressable
                onPress={() => {
                  clearCustomer();
                  setPickerOpen(false);
                }}
                style={({ pressed }) => ({
                  paddingVertical: 12,
                  borderRadius: 12,
                  alignItems: "center",
                  backgroundColor: pressed ? colors.cardPressed : colors.card,
                  borderWidth: 1,
                  borderColor: colors.border,
                })}
              >
                <Text style={{ color: colors.danger, fontWeight: "900" }}>Clear Customer</Text>
              </Pressable>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
