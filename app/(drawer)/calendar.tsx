// app/(drawer)/calendar.tsx
import { useFocusEffect } from "@react-navigation/native";
import { Stack, useRouter } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";

import { colors } from "../../src/theme/colors";
import { PAGE_PAD, gridStylesWithCols, ui } from "../../src/theme/ui";

import type { WorkOrder } from "../../src/data/types";
import { loadWorkOrders, seedWorkOrdersIfEmpty } from "../../src/storage/workOrders";

/** ---------------- helpers ---------------- */
function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function ymdLocal(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function getWODateIsoLike(wo: any): string | undefined {
  return (
    wo?.scheduledFor ??
    wo?.scheduledDate ??
    wo?.scheduledAt ??
    wo?.date ??
    wo?.startDate ??
    wo?.createdAt
  );
}
function safeDateFromIso(iso: string): Date | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}
function startOfDayLocal(d: Date) {
  // Noon helps avoid some TZ edge cases
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
}
function addDays(d: Date, delta: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta, 12, 0, 0, 0);
}
function prettyDay(d: Date) {
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** ---------------- constants ---------------- */
const WINDOW_DAYS = 30; // Today + next 30 days
const MAX_PER_DAY_PREVIEW = 6;

function Card({
  children,
  subtle,
}: {
  children: React.ReactNode;
  subtle?: boolean;
}) {
  return (
    <View
      style={{
        backgroundColor: subtle ? colors.bg : colors.card,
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

export default function CalendarScreen() {
  const router = useRouter();
  const scrollRef = useRef<ScrollView | null>(null);
  const { width } = useWindowDimensions();

  const [items, setItems] = useState<WorkOrder[]>([]);
  const [selected, setSelected] = useState<string>(() => ymdLocal(new Date()));

  /** ---------- responsive layout ---------- */
  const isWide = width >= 768; // tablet+
  const headerGrid = useMemo(() => gridStylesWithCols(isWide ? 2 : 1, 12), [isWide]);

  const refresh = useCallback(async () => {
    await seedWorkOrdersIfEmpty();
    const all = await loadWorkOrders();
    setItems(all ?? []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const today = useMemo(() => startOfDayLocal(new Date()), []);
  const todayKey = useMemo(() => ymdLocal(new Date()), []);

  // Group work orders by local day key
  const itemsByDay = useMemo(() => {
    const map = new Map<string, WorkOrder[]>();

    for (const wo of items) {
      const iso = getWODateIsoLike(wo as any);
      if (!iso) continue;
      const d = safeDateFromIso(iso);
      if (!d) continue;

      const key = ymdLocal(d);
      const arr = map.get(key) ?? [];
      arr.push(wo);
      map.set(key, arr);
    }

    for (const [k, arr] of map.entries()) {
      arr.sort((a: any, b: any) => String(a?.title ?? "").localeCompare(String(b?.title ?? "")));
      map.set(k, arr);
    }

    return map;
  }, [items]);

  // Rolling window of days starting today
  const windowDays = useMemo(() => {
    const out: Date[] = [];
    for (let i = 0; i <= WINDOW_DAYS; i++) out.push(addDays(today, i));
    return out;
  }, [today]);

  // Build sections; keep days that have items OR selected day OR today
  const sections = useMemo(() => {
    const out: Array<{ key: string; date: Date; items: WorkOrder[] }> = [];

    for (const d of windowDays) {
      const key = ymdLocal(d);
      const arr = itemsByDay.get(key) ?? [];
      const shouldShow = arr.length > 0 || key === selected || key === todayKey;
      if (!shouldShow) continue;
      out.push({ key, date: d, items: arr });
    }

    // If nothing at all, show all days so user sees the window
    if (out.length === 0) {
      for (const d of windowDays) {
        const key = ymdLocal(d);
        out.push({ key, date: d, items: [] });
      }
    }

    return out;
  }, [windowDays, itemsByDay, selected, todayKey]);

  const jumpToToday = useCallback(() => {
    setSelected(todayKey);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [todayKey]);

  const jumpToNextWithWork = useCallback(() => {
    const next = sections.find((s) => s.key >= todayKey && s.items.length > 0);
    if (!next) return;
    setSelected(next.key);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, [sections, todayKey]);

  return (
    <ScrollView
      ref={(r) => (scrollRef.current = r)}
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[ui.page, ui.pageWeb, { gap: 12, paddingBottom: PAGE_PAD + 28 }]}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: "Schedule" }} />

      {/* Header */}
      <View style={headerGrid.container}>
        <View style={headerGrid.item}>
          <Card>
            <View style={{ gap: 6 }}>
              <Text style={{ color: colors.text, fontWeight: "900", fontSize: 18 }}>Rolling Schedule</Text>
              <Text style={{ color: colors.mutedText, fontWeight: "800" }}>
                Showing today through the next {WINDOW_DAYS} days
              </Text>
            </View>
          </Card>
        </View>

        <View style={headerGrid.item}>
          <Card>
            <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
              <Pressable
                onPress={jumpToToday}
                style={({ pressed }) => ({
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                  borderRadius: 999,
                  backgroundColor: pressed ? colors.cardPressed : colors.card2,
                  borderWidth: 1,
                  borderColor: colors.border,
                })}
              >
                <Text style={{ color: colors.text, fontWeight: "900", fontSize: 12 }}>Today</Text>
              </Pressable>

              <Pressable
                onPress={jumpToNextWithWork}
                style={({ pressed }) => ({
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                  borderRadius: 999,
                  backgroundColor: pressed ? colors.cardPressed : colors.card2,
                  borderWidth: 1,
                  borderColor: colors.border,
                })}
              >
                <Text style={{ color: colors.text, fontWeight: "900", fontSize: 12 }}>Next Job</Text>
              </Pressable>

              <Pressable
                onPress={refresh}
                style={({ pressed }) => ({
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                  borderRadius: 999,
                  backgroundColor: pressed ? colors.brandPressed : colors.brand,
                })}
              >
                <Text style={{ color: colors.onBrand, fontWeight: "900", fontSize: 12 }}>Refresh</Text>
              </Pressable>
            </View>
          </Card>
        </View>
      </View>

      {/* Agenda list */}
      {sections.map((s) => {
        const isSelected = s.key === selected;
        const isToday = s.key === todayKey;

        return (
          <View key={s.key} style={{ gap: 10 }}>
            {/* Day header */}
            <Pressable
              onPress={() => setSelected(s.key)}
              style={({ pressed }) => ({
                padding: 12,
                borderRadius: 16,
                backgroundColor: pressed ? colors.cardPressed : colors.card,
                borderWidth: isSelected ? 2 : 1,
                borderColor: isSelected ? colors.brand : colors.border,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              })}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: "900" }} numberOfLines={1}>
                  {prettyDay(s.date)}
                </Text>

                {isToday && (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: colors.brand,
                    }}
                  />
                )}
              </View>

              <Text style={{ color: colors.mutedText, fontWeight: "900" }}>{s.items.length}</Text>
            </Pressable>

            {/* Items */}
            {s.items.length === 0 ? (
              isSelected ? (
                <Text style={{ color: colors.mutedText, paddingLeft: 12 }}>No work orders for this day.</Text>
              ) : null
            ) : (
              <View style={{ gap: 10, paddingHorizontal: 6 }}>
                {s.items.slice(0, isSelected ? 999 : MAX_PER_DAY_PREVIEW).map((wo: any) => (
                  <Pressable
                    key={wo.id}
                    onPress={() => router.push(`/(drawer)/work-order/${wo.id}` as any)}
                    style={({ pressed }) => ({
                      padding: 12,
                      borderRadius: 16,
                      backgroundColor: pressed ? colors.cardPressed : colors.card,
                      borderWidth: 1,
                      borderColor: colors.border,
                      gap: 4,
                    })}
                  >
                    <Text style={{ color: colors.text, fontWeight: "900" }} numberOfLines={1}>
                      {wo.title ?? "Work Order"}
                    </Text>
                    {!!wo.status && <Text style={{ color: colors.mutedText }}>{String(wo.status)}</Text>}
                    {!!wo.customerName && (
                      <Text style={{ color: colors.mutedText }} numberOfLines={1}>
                        {wo.customerName}
                      </Text>
                    )}
                  </Pressable>
                ))}

                {!isSelected && s.items.length > MAX_PER_DAY_PREVIEW && (
                  <Pressable
                    onPress={() => setSelected(s.key)}
                    style={({ pressed }) => ({
                      alignSelf: "flex-start",
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      borderRadius: 999,
                      backgroundColor: pressed ? colors.cardPressed : colors.bg,
                      borderWidth: 1,
                      borderColor: colors.border,
                    })}
                  >
                    <Text style={{ color: colors.text, fontWeight: "900", fontSize: 12 }}>
                      Show {s.items.length - MAX_PER_DAY_PREVIEW} more
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}
