// app/(drawer)/index.tsx
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { Stack, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";

import { colors } from "../../src/theme/colors";
import { PAGE_PAD, gridStyles, ui } from "../../src/theme/ui";

import type { WorkOrder } from "../../src/data/types";
import { loadWorkOrders, seedWorkOrdersIfEmpty } from "../../src/storage/workOrders";

/** ---------- helpers ---------- */
function money(n: number) {
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function pickDate(v: any): Date | null {
  const raw =
    v?.scheduledFor ??
    v?.scheduledDate ??
    v?.scheduledAt ??
    v?.date ??
    v?.startDate ??
    v?.createdAt;

  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function statusLabel(s: any) {
  if (s === "scheduled") return "Scheduled";
  if (s === "in-progress") return "In Progress";
  if (s === "complete") return "Complete";
  return "Scheduled";
}

function getTotal(w: any): number {
  const n = w?.total ?? w?.invoiceTotal ?? w?.amount ?? w?.price ?? w?.grandTotal ?? 0;
  const x = Number(n);
  return Number.isFinite(x) ? x : 0;
}

function getMiles(w: any): number {
  const n = w?.mileage ?? w?.miles ?? w?.tripMiles ?? 0;
  const x = Number(n);
  return Number.isFinite(x) ? x : 0;
}

function isSameMonth(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

function titleOf(w: any) {
  return w?.title ?? w?.jobName ?? w?.summary ?? "Work Order";
}
function subtitleOf(w: any) {
  return w?.customerName ?? w?.customer ?? w?.location ?? "";
}

type Action = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  primary?: boolean;
  onPress: () => void;
};

function SectionCard({
  title,
  right,
  children,
}: {
  title: string;
  right?: React.ReactNode;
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
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "900" }}>{title}</Text>
        {!!right && <View style={{ flexDirection: "row", gap: 12 }}>{right}</View>}
      </View>
      {children}
    </View>
  );
}

function StatTile({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View
      style={{
        width: "100%",
        padding: 12,
        borderRadius: 14,
        backgroundColor: colors.card2,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text style={{ color: colors.mutedText, fontWeight: "800" }}>{label}</Text>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: "900", marginTop: 6 }}>
        {value}
      </Text>
    </View>
  );
}

function ActionButton({
  a,
}: {
  a: Action;
}) {
  return (
    <Pressable
      onPress={a.onPress}
      style={({ pressed }) => ({
        width: "100%",
        paddingVertical: 12,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 8,
        backgroundColor: a.primary
          ? pressed
            ? colors.brandPressed
            : colors.brand
          : pressed
          ? colors.cardPressed
          : colors.card2,
        borderWidth: a.primary ? 0 : 1,
        borderColor: colors.border,
      })}
      accessibilityRole="button"
      accessibilityLabel={a.label}
    >
      <Ionicons name={a.icon} size={18} color={a.primary ? colors.onBrand : colors.text} />
      <Text style={{ color: a.primary ? colors.onBrand : colors.text, fontWeight: "900" }}>
        {a.label}
      </Text>
    </Pressable>
  );
}

export default function DashboardScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [items, setItems] = useState<WorkOrder[]>([]);
  const now = useMemo(() => new Date(), []);

  /** ---------- data ---------- */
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

  /** ---------- computed ---------- */
  const nextThree = useMemo(() => {
    return [...items]
      .filter((w) => (w as any)?.status !== "complete")
      .map((w) => ({ w, d: pickDate(w) }))
      .sort((a, b) => {
        const at = a.d ? a.d.getTime() : Number.POSITIVE_INFINITY;
        const bt = b.d ? b.d.getTime() : Number.POSITIVE_INFINITY;
        return at - bt;
      })
      .slice(0, 3)
      .map((x) => x.w);
  }, [items]);

  const revenueAllTime = useMemo(() => {
    return items
      .filter((w) => (w as any)?.status === "complete")
      .reduce((sum, w) => sum + getTotal(w), 0);
  }, [items]);

  const revenueThisMonth = useMemo(() => {
    return items
      .filter((w) => (w as any)?.status === "complete")
      .filter((w) => {
        const d = pickDate(w);
        return d ? isSameMonth(d, now) : false;
      })
      .reduce((sum, w) => sum + getTotal(w), 0);
  }, [items, now]);

  const milesAllTime = useMemo(() => items.reduce((sum, w) => sum + getMiles(w), 0), [items]);

  const milesThisMonth = useMemo(() => {
    return items
      .filter((w) => {
        const d = pickDate(w);
        return d ? isSameMonth(d, now) : false;
      })
      .reduce((sum, w) => sum + getMiles(w), 0);
  }, [items, now]);

  /** ---------- nav ---------- */
  const goJobs = () => router.push("/(drawer)/jobs");
  const goNew = () => router.push("/(drawer)/work-order/new");
  const goWorkOrder = (id: string) => router.push(`/(drawer)/work-order/${id}` as any);
  const goCustomers = () => router.push("/(drawer)/customers");
  const goAddCustomer = () => router.push("/(drawer)/add-customer");
  const goCalendar = () => router.push("/(drawer)/calendar");
  const goExport = () => router.push("/(drawer)/export");

  const actions: Action[] = useMemo(
    () => [
      { label: "New Job", icon: "add-circle", primary: true, onPress: goNew },
      { label: "Schedule", icon: "calendar", onPress: goCalendar },
      { label: "Jobs", icon: "briefcase", onPress: goJobs },
      { label: "Customers", icon: "people", onPress: goCustomers },
      { label: "Add Customer", icon: "person-add", onPress: goAddCustomer },
      { label: "Export", icon: "download", onPress: goExport },
    ],
    []
  );

  /** ---------- responsive grids ---------- */
  // Quick actions: 1 col phone, 2 col tablet, 3 col desktop (based on ui.ts helper)
  const actionsGrid = useMemo(() => gridStyles(width, 10), [width]);

  // Stat tiles: 1 col phone, 2 col tablet+
  const statsCols = width >= 768 ? 2 : 1;
  const statsGrid = useMemo(() => {
    const gap = 10;
    return {
      cols: statsCols,
      gap,
      container: {
        flexDirection: "row" as const,
        flexWrap: "wrap" as const,
        marginHorizontal: -gap / 2,
      },
      item: {
        width: `${100 / statsCols}%`,
        paddingHorizontal: gap / 2,
        paddingVertical: gap / 2,
      },
    };
  }, [statsCols]);

  // Desktop layout: 2-column page (left = actions + next jobs, right = revenue + mileage)
  const isDesktop = width >= 1100;
  const pageCols = isDesktop ? 2 : 1;
  const pageGap = 14;

  const pageGrid = useMemo(() => {
    return {
      container: {
        flexDirection: "row" as const,
        flexWrap: "wrap" as const,
        marginHorizontal: -pageGap / 2,
      },
      col: {
        width: `${100 / pageCols}%`,
        paddingHorizontal: pageGap / 2,
        paddingVertical: pageGap / 2,
      },
    };
  }, [pageCols]);

  /** ---------- ui ---------- */
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[ui.page, { paddingBottom: PAGE_PAD + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen
        options={{
          title: "Dashboard",
          headerRight: () => (
            <View style={{ flexDirection: "row", gap: 6 }}>
              <Pressable
                onPress={goExport}
                hitSlop={10}
                style={({ pressed }) => ({
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: pressed ? colors.cardPressed : "transparent",
                })}
                accessibilityRole="button"
                accessibilityLabel="Export"
              >
                <Ionicons name="download" size={20} color={colors.text} />
              </Pressable>

              <Pressable
                onPress={goCalendar}
                hitSlop={10}
                style={({ pressed }) => ({
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: pressed ? colors.cardPressed : "transparent",
                })}
                accessibilityRole="button"
                accessibilityLabel="Calendar"
              >
                <Ionicons name="calendar" size={20} color={colors.text} />
              </Pressable>
            </View>
          ),
        }}
      />

      <View style={[ui.pageWeb, { gap: 14 }]}>
        {/* Title */}
        <View style={{ gap: 4 }}>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: "900" }}>Dashboard</Text>
          <Text style={{ color: colors.mutedText }}>
            Quick view of jobs, revenue, mileage — and your schedule.
          </Text>
        </View>

        {/* Responsive page layout */}
        <View style={pageGrid.container}>
          {/* LEFT COLUMN */}
          <View style={pageGrid.col}>
            <View style={{ gap: 14 }}>
              {/* Quick Actions */}
              <SectionCard
                title="Quick Actions"
                right={
                  <Pressable onPress={refresh} hitSlop={10}>
                    <Text style={{ color: colors.brand, fontWeight: "900" }}>Refresh</Text>
                  </Pressable>
                }
              >
                <View style={actionsGrid.container}>
                  {actions.map((a) => (
                    <View key={a.label} style={actionsGrid.item}>
                      <ActionButton a={a} />
                    </View>
                  ))}
                </View>
              </SectionCard>

              {/* Next 3 Jobs */}
              <SectionCard
                title="Next 3 Jobs"
                right={
                  <>
                    <Pressable onPress={goCalendar} hitSlop={10}>
                      <Text style={{ color: colors.brand, fontWeight: "900" }}>Schedule</Text>
                    </Pressable>
                    <Pressable onPress={goJobs} hitSlop={10}>
                      <Text style={{ color: colors.brand, fontWeight: "900" }}>View</Text>
                    </Pressable>
                  </>
                }
              >
                {nextThree.length === 0 ? (
                  <Text style={{ color: colors.mutedText }}>
                    No upcoming jobs yet — tap <Text style={{ fontWeight: "900" }}>New Job</Text> to
                    add one.
                  </Text>
                ) : (
                  <View style={{ gap: 10 }}>
                    {nextThree.map((w) => {
                      const id = String((w as any).id);
                      const d = pickDate(w);

                      const when = d
                        ? d.toLocaleString(undefined, {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })
                        : "No date set";

                      const title = titleOf(w);
                      const subtitle = subtitleOf(w);

                      return (
                        <Pressable
                          key={id}
                          onPress={() => goWorkOrder(id)}
                          style={({ pressed }) => ({
                            padding: 12,
                            borderRadius: 14,
                            backgroundColor: pressed ? colors.cardPressed : colors.card2,
                            borderWidth: 1,
                            borderColor: colors.border,
                          })}
                        >
                          <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
                            <View style={{ flex: 1 }}>
                              <Text style={{ color: colors.text, fontWeight: "900" }} numberOfLines={1}>
                                {title}
                              </Text>

                              {!!subtitle && (
                                <Text style={{ color: colors.mutedText }} numberOfLines={1}>
                                  {subtitle}
                                </Text>
                              )}

                              <Text style={{ color: colors.mutedText, marginTop: 4 }}>{when}</Text>
                            </View>

                            <View style={{ alignItems: "flex-end", justifyContent: "center" }}>
                              <Text style={{ color: colors.text, fontWeight: "900" }}>
                                {statusLabel((w as any).status)}
                              </Text>
                            </View>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </SectionCard>
            </View>
          </View>

          {/* RIGHT COLUMN */}
          <View style={pageGrid.col}>
            <View style={{ gap: 14 }}>
              {/* Revenue */}
              <SectionCard title="Revenue">
                <View style={statsGrid.container}>
                  <View style={statsGrid.item}>
                    <StatTile label="This month" value={money(revenueThisMonth)} />
                  </View>
                  <View style={statsGrid.item}>
                    <StatTile label="All time" value={money(revenueAllTime)} />
                  </View>
                </View>

                <Text style={{ color: colors.mutedText }}>
                  Uses <Text style={{ fontWeight: "900" }}>Completed</Text> jobs only.
                </Text>
              </SectionCard>

              {/* Mileage */}
              <SectionCard title="Mileage">
                <View style={statsGrid.container}>
                  <View style={statsGrid.item}>
                    <StatTile label="This month" value={`${milesThisMonth.toFixed(1)} mi`} />
                  </View>
                  <View style={statsGrid.item}>
                    <StatTile label="All time" value={`${milesAllTime.toFixed(1)} mi`} />
                  </View>
                </View>

                <Text style={{ color: colors.mutedText }}>Uses mileage / miles / tripMiles if present.</Text>
              </SectionCard>
            </View>
          </View>
        </View>

        <View style={{ height: 6 }} />
      </View>
    </ScrollView>
  );
}
