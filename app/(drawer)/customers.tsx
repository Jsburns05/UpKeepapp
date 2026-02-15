// app/(drawer)/customers.tsx
import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

import { colors } from "../../src/theme/colors";
import { PAGE_PAD, gridStylesWithCols, ui } from "../../src/theme/ui";

import type { Customer } from "../../src/data/customers";
import { deleteCustomer, loadCustomers } from "../../src/storage/customers";

/** helpers */
function clean(v: any) {
  return String(v ?? "").trim();
}

function telSanitize(phone: string) {
  // keep digits and + only
  return String(phone ?? "").replace(/[^\d+]/g, "");
}

async function openPhone(phone?: string) {
  const p = clean(phone);
  if (!p) {
    Alert.alert("No phone number", "This customer doesn't have a phone number saved.");
    return;
  }

  const url = `tel:${telSanitize(p)}`;
  const ok = await Linking.canOpenURL(url);
  if (!ok) {
    Alert.alert("Can't place call", "Your device doesn't support calling from this app.");
    return;
  }

  await Linking.openURL(url);
}

async function openMaps(address?: string) {
  const a = clean(address);
  if (!a) {
    Alert.alert("No address", "This customer doesn't have an address saved.");
    return;
  }

  // Works on iOS + Android + Web
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}`;
  const ok = await Linking.canOpenURL(url);
  if (!ok) {
    Alert.alert("Can't open maps", "No maps app is available.");
    return;
  }

  await Linking.openURL(url);
}

function Card({ children }: { children: React.ReactNode }) {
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
      {children}
    </View>
  );
}

function ActionLink({
  label,
  color,
  onPress,
}: {
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={10}>
      <Text style={{ color, fontWeight: "900" }}>{label}</Text>
    </Pressable>
  );
}

export default function CustomersScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [items, setItems] = useState<Customer[]>([]);
  const [q, setQ] = useState("");

  const isWide = width >= 768; // tablet+
  const listGrid = useMemo(() => gridStylesWithCols(isWide ? 2 : 1, 12), [isWide]);

  const refresh = useCallback(async () => {
    const all = await loadCustomers();
    setItems(all ?? []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const filtered = useMemo(() => {
    const s = clean(q).toLowerCase();
    if (!s) return items;

    return items.filter((c) => {
      const name = String(c.name ?? "").toLowerCase();
      const phone = String(c.phone ?? "").toLowerCase();
      const email = String(c.email ?? "").toLowerCase();
      const address = String(c.address ?? "").toLowerCase();
      return name.includes(s) || phone.includes(s) || email.includes(s) || address.includes(s);
    });
  }, [items, q]);

  const goAdd = () => router.push("/(drawer)/add-customer");

  const confirmDelete = useCallback(
    (c: Customer) => {
      Alert.alert("Delete customer?", c.name, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteCustomer(c.id);
            refresh();
          },
        },
      ]);
    },
    [refresh]
  );

  const goNewJobForCustomer = useCallback(
    (c: Customer) => {
      router.push(`/(drawer)/work-order/new?customerId=${encodeURIComponent(c.id)}`);
    },
    [router]
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[ui.page, ui.pageWeb, { gap: 12, paddingBottom: PAGE_PAD + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Card>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
          }}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: colors.text, fontSize: 22, fontWeight: "900" }}>Customers</Text>
            <Text style={{ color: colors.mutedText, fontWeight: "800" }}>
              Tap a customer to start a new job for them.
            </Text>
          </View>

          <Pressable onPress={goAdd} hitSlop={10}>
            <Text style={{ color: colors.brand, fontWeight: "900" }}>Add</Text>
          </Pressable>
        </View>

        {/* Search */}
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search name, phone, email, address…"
          placeholderTextColor={colors.mutedText}
          style={ui.input}
        />
      </Card>

      {/* List */}
      {filtered.length === 0 ? (
        <Text style={{ color: colors.mutedText }}>No customers yet.</Text>
      ) : (
        <View style={listGrid.container}>
          {filtered.map((c) => (
            // ✅ wrapper owns the column width + gutters
            <View key={c.id} style={listGrid.item}>
              <Pressable
                onPress={() => goNewJobForCustomer(c)}
                style={({ pressed }) => ({
                  width: "100%",
                  padding: 14,
                  borderRadius: 18,
                  backgroundColor: pressed ? colors.cardPressed : colors.card,
                  borderWidth: 1,
                  borderColor: colors.border,
                  gap: 8,
                })}
              >
                {/* Name */}
                <Text style={{ color: colors.text, fontWeight: "900" }} numberOfLines={1}>
                  {c.name}
                </Text>

                {/* Contact */}
                {!!c.phone && <Text style={{ color: colors.mutedText }}>{c.phone}</Text>}
                {!!c.email && <Text style={{ color: colors.mutedText }}>{c.email}</Text>}

                {/* Address (tap to open maps) */}
                {!!c.address && (
                  <Pressable onPress={() => openMaps(c.address)} hitSlop={10}>
                    <Text style={{ color: colors.brand, fontWeight: "900" }} numberOfLines={2}>
                      {c.address}
                    </Text>
                  </Pressable>
                )}

                {/* Actions */}
                <View style={{ flexDirection: "row", gap: 14, marginTop: 4, flexWrap: "wrap" }}>
                  <ActionLink
                    label="New job"
                    color={colors.brand}
                    onPress={() => goNewJobForCustomer(c)}
                  />
                  {!!c.phone && (
                    <ActionLink
                      label="Call"
                      color={colors.success}
                      onPress={() => openPhone(c.phone)}
                    />
                  )}
                  <ActionLink
                    label="Delete"
                    color={colors.danger}
                    onPress={() => confirmDelete(c)}
                  />
                </View>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
