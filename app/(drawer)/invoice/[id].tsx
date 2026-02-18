// app/(drawer)/invoice/[id].tsx
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";

import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { colors } from "../../../src/theme/colors";
import { PAGE_PAD, gridStylesWithCols, ui } from "../../../src/theme/ui";

import type { Invoice, MoneyLineItem } from "../../../src/data/types";
import { getInvoiceById, updateInvoice } from "../../../src/storage/invoices";
import { getWorkOrderById } from "../../../src/storage/workOrders";

import { buildInvoiceHtml } from "../../../src/utils/invoiceHtml";
import { DEFAULT_TAX_RATE, computeTotals } from "../../../src/utils/money";

/** ---------------- helpers ---------------- */
function money(n: number) {
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clean(v: any) {
  return String(v ?? "").trim();
}

/**
 * ✅ IMPORTANT:
 * Some components store line label as "description".
 * We accept label/description/name/title.
 */
function normalizeLines(lines: any): MoneyLineItem[] {
  if (!Array.isArray(lines)) return [];
  return lines.map((l) => {
    const label = clean(l?.label ?? l?.description ?? l?.name ?? l?.title);
    const amount = Number.isFinite(Number(l?.amount)) ? Number(l.amount) : 0;
    return { id: String(l?.id ?? uid()), label, amount };
  });
}

function stableLineKey(lines: MoneyLineItem[]) {
  // helps us detect changes without deep-equal libs
  return (lines ?? [])
    .map((l) => `${clean(l.label)}:${Number.isFinite(l.amount) ? l.amount : 0}`)
    .join("|");
}

function Card({
  title,
  children,
  right,
}: {
  title: string;
  children: React.ReactNode;
  right?: React.ReactNode;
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
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: colors.text, fontWeight: "900" }}>{title}</Text>
        {!!right && <View>{right}</View>}
      </View>
      {children}
    </View>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <Text style={{ color: colors.mutedText, fontWeight: "800", flex: 1 }}>{label}</Text>
      <View style={{ alignItems: "flex-end" }}>{value}</View>
    </View>
  );
}

export default function InvoiceScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();

  const [inv, setInv] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // ✅ Web layout fix: base "wide" on the CONTENT width (not the window that includes the drawer)
  const MAX_CONTENT_WIDTH = 1240;
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const isWide = contentWidth >= 1100;

  const fieldGrid = useMemo(() => gridStylesWithCols(isWide ? 2 : 1, 12), [isWide]);

  /**
   * ✅ ALWAYS sync invoice from work order money lines (authoritative source).
   * This is what guarantees "transfer all line items".
   */
  const syncFromWorkOrder = useCallback(async (invoice: Invoice): Promise<Invoice> => {
    const wo = await getWorkOrderById(String(invoice.workOrderId));
    if (!wo) return invoice;

    const woLines = normalizeLines((wo as any)?.money?.lines);
    const nextLines = woLines;

    const taxRate = Number.isFinite(Number(invoice.taxRate)) ? Number(invoice.taxRate) : DEFAULT_TAX_RATE;
    const totals = computeTotals(nextLines, taxRate);

    const currentKey = stableLineKey(normalizeLines((invoice as any)?.lines));
    const nextKey = stableLineKey(nextLines);

    const nextPatch: Partial<Invoice> = {
      // overwrite lines + totals
      lines: nextLines,
      taxRate,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,

      // keep invoice description unless empty; if empty, pull from work order notes
      description: invoice.description ?? (wo as any)?.notes,

      // pull snapshot fields if invoice doesn't have them
      disclaimer: (invoice as any).disclaimer ?? (wo as any)?.disclaimer,
      customerSignature: (invoice as any).customerSignature ?? (wo as any)?.customerSignature,
      customerSignedName: (invoice as any).customerSignedName ?? (wo as any)?.customerSignedName,
      customerSignedDate: (invoice as any).customerSignedDate ?? (wo as any)?.customerSignedDate,
      photos:
        Array.isArray((invoice as any).photos) && (invoice as any).photos.length
          ? (invoice as any).photos
          : ((wo as any)?.photos ?? []),
      scheduledFor: (invoice as any).scheduledFor ?? (wo as any)?.scheduledFor,
      mileage: Number.isFinite((invoice as any).mileage) ? (invoice as any).mileage : (wo as any)?.mileage,

      updatedAt: new Date().toISOString(),
    };

    // Only write to storage if the lines actually changed (avoid extra writes)
    if (currentKey !== nextKey) {
      const updated = await updateInvoice(String(invoice.id), nextPatch as any);
      return (updated ?? { ...invoice, ...(nextPatch as any) }) as Invoice;
    }

    // Even if lines didn't change, totals/fields might be missing; safe to update if needed
    // (optional) If you want to keep it minimal, remove this block.
    const updated = await updateInvoice(String(invoice.id), nextPatch as any);
    return (updated ?? { ...invoice, ...(nextPatch as any) }) as Invoice;
  }, []);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const found = await getInvoiceById(String(id));
      if (!found) {
        setInv(null);
        return;
      }

      // ✅ force sync so invoice always shows the work order money lines
      const synced = await syncFromWorkOrder(found);
      setInv(synced);
    } finally {
      setLoading(false);
    }
  }, [id, syncFromWorkOrder]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const isPaid = useMemo(() => inv?.status === "paid", [inv]);

  const togglePaid = useCallback(async () => {
    if (!inv) return;
    try {
      const nextStatus = inv.status === "paid" ? "draft" : "paid";
      const next = await updateInvoice(inv.id, {
        status: nextStatus,
        paidAt: nextStatus === "paid" ? new Date().toISOString() : undefined,
        updatedAt: new Date().toISOString(),
      } as any);
      setInv((next as any) ?? { ...inv, status: nextStatus });
    } catch (e: any) {
      Alert.alert("Update failed", e?.message ?? "Unknown error");
    }
  }, [inv]);

  const onPrintOrShare = useCallback(async () => {
    if (!inv) return;
    try {
      const html = buildInvoiceHtml(inv);
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
      } else {
        Alert.alert("Saved", `Saved to: ${uri}`);
      }
    } catch (e: any) {
      Alert.alert("Print failed", e?.message ?? "Unknown error");
    }
  }, [inv]);

  const onSyncNow = useCallback(async () => {
    if (!inv) return;
    try {
      setSyncing(true);
      const synced = await syncFromWorkOrder(inv);
      setInv(synced);
      Alert.alert("Synced", "Line items updated from work order.");
    } catch (e: any) {
      Alert.alert("Sync failed", e?.message ?? "Unknown error");
    } finally {
      setSyncing(false);
    }
  }, [inv, syncFromWorkOrder]);

  if (loading) {
    return (
      <View style={[ui.screen, { gap: 10 }]}>
        <Stack.Screen options={{ title: "Invoice" }} />
        <Text style={{ color: colors.mutedText }}>Loading…</Text>
      </View>
    );
  }

  if (!inv) {
    return (
      <View style={[ui.screen, { gap: 10 }]}>
        <Stack.Screen options={{ title: "Invoice" }} />
        <Text style={{ color: colors.text, fontWeight: "900" }}>Invoice not found</Text>
        <Pressable onPress={() => router.back()} style={ui.buttonGhost}>
          <Text style={ui.buttonGhostText}>Back</Text>
        </Pressable>
      </View>
    );
  }

  const lines = normalizeLines(inv.lines).filter((l) => !!l.label || l.amount !== 0);
  const hasSignature = !!(inv as any).customerSignature;
  const photoCount = Array.isArray((inv as any).photos) ? (inv as any).photos.length : 0;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[
  ui.page,
  {
    gap: 20,
    paddingBottom: PAGE_PAD + 24,
    paddingHorizontal: width > 1200 ? 40 : 16, // responsive padding
    width: "100%",
  },
]}

      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: "Invoice" }} />

      {/* Header */}
      <View style={{ gap: 4 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: "900" }}>{inv.businessName}</Text>
        <Text style={{ color: colors.mutedText, fontWeight: "800" }}>{inv.legalName}</Text>
      </View>

      <View style={fieldGrid.container}>
        {/* Status */}
        <View style={fieldGrid.item}>
          <Card
            title="Status"
            right={
              <Pressable onPress={onSyncNow} disabled={syncing} hitSlop={10}>
                <Text style={{ color: colors.brand, fontWeight: "900", opacity: syncing ? 0.6 : 1 }}>
                  {syncing ? "Syncing…" : "Sync"}
                </Text>
              </Pressable>
            }
          >
            <Text style={{ color: isPaid ? colors.success : colors.brand, fontWeight: "900" }}>
              {isPaid ? "PAID" : "DRAFT / UNPAID"}
            </Text>

            <Pressable
              onPress={togglePaid}
              style={({ pressed }) => ({
                marginTop: 6,
                paddingVertical: 12,
                borderRadius: 12,
                alignItems: "center",
                backgroundColor: pressed ? colors.cardPressed : colors.card2,
                borderWidth: 1,
                borderColor: colors.border,
              })}
            >
              <Text style={{ color: colors.text, fontWeight: "900" }}>{isPaid ? "Mark Unpaid" : "Mark Paid"}</Text>
            </Pressable>
          </Card>
        </View>

        {/* Customer */}
        <View style={fieldGrid.item}>
          <Card title="Customer">
            <Text style={{ color: colors.text, fontWeight: "900" }}>{inv.customerName || "—"}</Text>

            <View style={{ height: 10 }} />

            <Text style={{ color: colors.text, fontWeight: "900" }}>Description of Work</Text>
            <Text style={{ color: colors.mutedText, fontWeight: "700" }}>{inv.description || "—"}</Text>

            <View style={{ height: 10 }} />

            <Row label="Scheduled" value={<Text style={{ color: colors.text, fontWeight: "900" }}>{(inv as any).scheduledFor ? "Yes" : "—"}</Text>} />
            <Row label="Mileage" value={<Text style={{ color: colors.text, fontWeight: "900" }}>{Number.isFinite((inv as any).mileage) ? String((inv as any).mileage) : "—"}</Text>} />
            <Row label="Photos" value={<Text style={{ color: colors.text, fontWeight: "900" }}>{photoCount ? String(photoCount) : "—"}</Text>} />
          </Card>
        </View>

        {/* ✅ Line Items */}
        <View style={fieldGrid.item}>
          <Card title="Line Items">
            {lines.length === 0 ? (
              <Text style={{ color: colors.mutedText, fontWeight: "700" }}>
                No line items found. (This means the linked work order has no saved money lines.)
              </Text>
            ) : (
              <View style={{ gap: 10 }}>
                {lines.map((l) => (
                  <View key={l.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
                    <Text style={{ color: colors.text, fontWeight: "800", flex: 1 }} numberOfLines={2}>
                      {l.label || "Item"}
                    </Text>
                    <Text style={{ color: colors.text, fontWeight: "900" }}>{money(l.amount)}</Text>
                  </View>
                ))}
              </View>
            )}
          </Card>
        </View>

        {/* Totals */}
        <View style={fieldGrid.item}>
          <Card title="Totals">
            <Row label="Subtotal" value={<Text style={{ color: colors.text, fontWeight: "900" }}>{money(inv.subtotal)}</Text>} />
            <Row
              label={`Tax (${Math.round((inv.taxRate ?? 0) * 100)}%)`}
              value={<Text style={{ color: colors.text, fontWeight: "900" }}>{money(inv.tax)}</Text>}
            />
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <Row label="Total" value={<Text style={{ color: colors.text, fontWeight: "900" }}>{money(inv.total)}</Text>} />
          </Card>
        </View>

        {/* Disclaimer */}
        <View style={fieldGrid.item}>
          <Card title="Disclaimer">
            <Text style={{ color: colors.mutedText, fontWeight: "700" }}>{(inv as any).disclaimer || "—"}</Text>
          </Card>
        </View>

        {/* Signature */}
        <View style={fieldGrid.item}>
          <Card title="Customer Signature">
            <Row label="Name" value={<Text style={{ color: colors.text, fontWeight: "900" }}>{(inv as any).customerSignedName || "—"}</Text>} />
            <Row label="Date" value={<Text style={{ color: colors.text, fontWeight: "900" }}>{(inv as any).customerSignedDate || "—"}</Text>} />

            <View
              style={{
                marginTop: 10,
                height: 160,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.card,
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {hasSignature ? (
                <Image
                  source={{ uri: (inv as any).customerSignature }}
                  style={{ width: "100%", height: "100%" }}
                  resizeMode="contain"
                />
              ) : (
                <Text style={{ color: colors.mutedText, fontWeight: "800" }}>No signature on invoice</Text>
              )}
            </View>
          </Card>
        </View>

        {/* Print/share */}
        <View style={fieldGrid.item}>
          <Pressable
            onPress={onPrintOrShare}
            style={({ pressed }) => ({
              width: "100%",
              paddingVertical: 12,
              borderRadius: 14,
              alignItems: "center",
              backgroundColor: pressed ? colors.brandPressed : colors.brand,
            })}
          >
            <Text style={{ color: colors.onBrand, fontWeight: "900" }}>Print / Share Invoice</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
