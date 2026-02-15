// app/(drawer)/export.tsx
import { useFocusEffect } from "@react-navigation/native";
import { Stack } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";

import { colors } from "../../src/theme/colors";
import { PAGE_PAD, ui } from "../../src/theme/ui";

import type { WorkOrder } from "../../src/data/types";
import { loadWorkOrders } from "../../src/storage/workOrders";

import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";

/** ---------- helpers ---------- */
function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function ymdLocal(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function money(n: number) {
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString(undefined, { style: "currency", currency: "USD" });
}
function isSameMonth(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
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
function getTotal(w: any): number {
  const n = w?.total ?? w?.invoiceTotal ?? w?.amount ?? w?.price ?? w?.grandTotal ?? 0;
  return Number.isFinite(Number(n)) ? Number(n) : 0;
}
function getMiles(w: any): number {
  const n = w?.mileage ?? w?.miles ?? w?.tripMiles ?? 0;
  return Number.isFinite(Number(n)) ? Number(n) : 0;
}
function csvEscape(v: any) {
  const s = String(v ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
function toCsv(headers: string[], rows: any[][]) {
  const head = headers.map(csvEscape).join(",");
  const body = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  return `${head}\n${body}\n`;
}

function downloadOnWeb(filename: string, content: string, mime = "text/csv") {
  // Works in expo web / react-native-web
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function shareOrDownload(filename: string, content: string, mime: string) {
  if (Platform.OS === "web") {
    downloadOnWeb(filename, content, mime);
    return;
  }

  // Native
  const uri = FileSystem.cacheDirectory + filename;
  await FileSystem.writeAsStringAsync(uri, content); // ✅ no EncodingType needed
  const canShare = await Sharing.isAvailableAsync();

  if (!canShare) {
    Alert.alert("Saved", `Saved export to: ${uri}`);
    return;
  }

  await Sharing.shareAsync(uri, {
    mimeType: mime,
    dialogTitle: "Export Task Lab Data",
    UTI: mime === "application/json" ? "public.json" : "public.comma-separated-values-text",
  });
}

export default function ExportScreen() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const now = useMemo(() => new Date(), []);

  const refresh = useCallback(async () => {
    const wo = await loadWorkOrders();
    setWorkOrders(wo ?? []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const totals = useMemo(() => {
    const totalJobs = workOrders.length;
    const completedJobs = workOrders.filter((w) => (w as any)?.status === "complete").length;

    const revenueAllTime = workOrders
      .filter((w) => (w as any)?.status === "complete")
      .reduce((sum, w) => sum + getTotal(w), 0);

    const revenueThisMonth = workOrders
      .filter((w) => (w as any)?.status === "complete")
      .filter((w) => {
        const d = pickDate(w);
        return d ? isSameMonth(d, now) : false;
      })
      .reduce((sum, w) => sum + getTotal(w), 0);

    const milesAllTime = workOrders.reduce((sum, w) => sum + getMiles(w), 0);

    const milesThisMonth = workOrders
      .filter((w) => {
        const d = pickDate(w);
        return d ? isSameMonth(d, now) : false;
      })
      .reduce((sum, w) => sum + getMiles(w), 0);

    return {
      totalJobs,
      completedJobs,
      revenueAllTime,
      revenueThisMonth,
      milesAllTime,
      milesThisMonth,
    };
  }, [workOrders, now]);

  const exportSummaryCsv = useCallback(async () => {
    const stamp = ymdLocal(new Date());
    const headers = ["metric", "value"];
    const rows = [
      ["export_date", stamp],
      ["total_jobs", totals.totalJobs],
      ["completed_jobs", totals.completedJobs],
      ["revenue_this_month", totals.revenueThisMonth.toFixed(2)],
      ["revenue_all_time", totals.revenueAllTime.toFixed(2)],
      ["miles_this_month", totals.milesThisMonth.toFixed(1)],
      ["miles_all_time", totals.milesAllTime.toFixed(1)],
    ];
    const csv = toCsv(headers, rows);
    await shareOrDownload(`tasklab_summary_${stamp}.csv`, csv, "text/csv");
  }, [totals]);

  const exportJobsCsv = useCallback(async () => {
    const stamp = ymdLocal(new Date());

    const headers = [
      "id",
      "title",
      "status",
      "scheduled",
      "customerName",
      "customerId",
      "total",
      "miles",
      "notes",
    ];

    const rows = (workOrders ?? []).map((w: any) => {
      const d = pickDate(w);
      const scheduled = d ? d.toISOString() : "";
      return [
        w?.id ?? "",
        w?.title ?? w?.jobName ?? w?.summary ?? "",
        w?.status ?? "",
        scheduled,
        w?.customerName ?? "",
        w?.customerId ?? "",
        getTotal(w).toFixed(2),
        getMiles(w).toFixed(1),
        w?.description ?? w?.notes ?? "",
      ];
    });

    const csv = toCsv(headers, rows);
    await shareOrDownload(`tasklab_jobs_${stamp}.csv`, csv, "text/csv");
  }, [workOrders]);

  const exportAllJson = useCallback(async () => {
    const stamp = ymdLocal(new Date());
    const payload = {
      exportedAt: new Date().toISOString(),
      summary: totals,
      workOrders,
    };
    const json = JSON.stringify(payload, null, 2);
    await shareOrDownload(`tasklab_export_${stamp}.json`, json, "application/json");
  }, [totals, workOrders]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[ui.page, { paddingBottom: PAGE_PAD + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: "Export" }} />

      <View style={[ui.pageWeb, { gap: 14 }]}>
        <View style={{ gap: 4 }}>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: "900" }}>Export Data</Text>
          <Text style={{ color: colors.mutedText }}>
            Export summary totals + your jobs list for accounting, taxes, or backups.
          </Text>
          {Platform.OS === "web" && (
            <Text style={{ color: colors.mutedText }}>
              Web: exports download directly to your computer.
            </Text>
          )}
        </View>

        {/* Summary card */}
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
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: "900" }}>Current Totals</Text>

          <View style={{ gap: 8 }}>
            <Text style={{ color: colors.text, fontWeight: "800" }}>
              Jobs: {totals.totalJobs} (Completed: {totals.completedJobs})
            </Text>
            <Text style={{ color: colors.text, fontWeight: "800" }}>
              Revenue (This Month): {money(totals.revenueThisMonth)}
            </Text>
            <Text style={{ color: colors.text, fontWeight: "800" }}>
              Revenue (All Time): {money(totals.revenueAllTime)}
            </Text>
            <Text style={{ color: colors.text, fontWeight: "800" }}>
              Miles (This Month): {totals.milesThisMonth.toFixed(1)} mi
            </Text>
            <Text style={{ color: colors.text, fontWeight: "800" }}>
              Miles (All Time): {totals.milesAllTime.toFixed(1)} mi
            </Text>
          </View>
        </View>

        {/* Export buttons */}
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable
            onPress={exportSummaryCsv}
            style={({ pressed }) => ({
              flex: 1,
              paddingVertical: 12,
              borderRadius: 14,
              alignItems: "center",
              backgroundColor: pressed ? colors.brandPressed : colors.brand,
            })}
          >
            <Text style={{ color: colors.onBrand, fontWeight: "900" }}>Export Summary CSV</Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable
            onPress={exportJobsCsv}
            style={({ pressed }) => ({
              flex: 1,
              paddingVertical: 12,
              borderRadius: 14,
              alignItems: "center",
              backgroundColor: pressed ? colors.cardPressed : colors.card,
              borderWidth: 1,
              borderColor: colors.border,
            })}
          >
            <Text style={{ color: colors.text, fontWeight: "900" }}>Export Jobs CSV</Text>
          </Pressable>

          <Pressable
            onPress={exportAllJson}
            style={({ pressed }) => ({
              flex: 1,
              paddingVertical: 12,
              borderRadius: 14,
              alignItems: "center",
              backgroundColor: pressed ? colors.cardPressed : colors.card,
              borderWidth: 1,
              borderColor: colors.border,
            })}
          >
            <Text style={{ color: colors.text, fontWeight: "900" }}>Export JSON Backup</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
