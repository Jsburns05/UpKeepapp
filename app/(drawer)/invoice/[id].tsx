import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { colors } from "../../../src/theme/colors";
import { PAGE_PAD, gridStylesWithCols, ui } from "../../../src/theme/ui";

import type { Invoice } from "../../../src/data/types";
import { getInvoiceById, updateInvoice } from "../../../src/storage/invoices";
import { buildInvoiceHtml } from "../../../src/utils/invoiceHtml";

function money(n: number) {
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString(undefined, { style: "currency", currency: "USD" });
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
      <Text style={{ color: colors.text, fontWeight: "900" }}>{title}</Text>
      {children}
    </View>
  );
}

export default function InvoiceScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();

  const [inv, setInv] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);

  const isWide = width >= 768; // tablet+
  const fieldGrid = useMemo(() => gridStylesWithCols(isWide ? 2 : 1, 12), [isWide]);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const found = await getInvoiceById(String(id));
      setInv(found);
    } finally {
      setLoading(false);
    }
  }, [id]);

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
      });
      setInv(next ?? inv);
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

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[ui.page, ui.pageWeb, { gap: 12, paddingBottom: PAGE_PAD + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: "Invoice" }} />

      {/* Header */}
      <View style={{ gap: 4 }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: "900" }}>{inv.businessName}</Text>
        <Text style={{ color: colors.mutedText, fontWeight: "800" }}>{inv.legalName}</Text>
      </View>

      {/* Two-column layout on tablet+ */}
      <View style={fieldGrid.container}>
        <View style={fieldGrid.item}>
          <Card title="Status">
            <Text style={{ color: isPaid ? colors.success : colors.brand, fontWeight: "900" }}>
              {isPaid ? "PAID" : "UNPAID"}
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
              <Text style={{ color: colors.text, fontWeight: "900" }}>
                {isPaid ? "Mark Unpaid" : "Mark Paid"}
              </Text>
            </Pressable>
          </Card>
        </View>

        <View style={fieldGrid.item}>
          <Card title="Customer">
            <Text style={{ color: colors.text, fontWeight: "800" }}>{inv.customerName || "—"}</Text>

            <Text style={{ color: colors.text, fontWeight: "900", marginTop: 10 }}>
              Description of Work
            </Text>
            <Text style={{ color: colors.mutedText, fontWeight: "700" }}>
              {inv.description || "—"}
            </Text>
          </Card>
        </View>

        <View style={fieldGrid.item}>
          <Card title="Totals">
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.mutedText, fontWeight: "800" }}>Subtotal</Text>
              <Text style={{ color: colors.text, fontWeight: "900" }}>{money(inv.subtotal)}</Text>
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.mutedText, fontWeight: "800" }}>
                Tax ({Math.round((inv.taxRate ?? 0) * 100)}%)
              </Text>
              <Text style={{ color: colors.text, fontWeight: "900" }}>{money(inv.tax)}</Text>
            </View>

            <View style={{ height: 1, backgroundColor: colors.border }} />

            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: colors.text, fontWeight: "900" }}>Total</Text>
              <Text style={{ color: colors.text, fontWeight: "900" }}>{money(inv.total)}</Text>
            </View>
          </Card>
        </View>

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
