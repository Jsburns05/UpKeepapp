import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import type { MoneyLineItem } from "../data/types";
import { colors } from "../theme/colors";
import { DEFAULT_TAX_RATE, computeTotals, formatMoney, moneyFromText } from "../utils/money";

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function MoneySection({
  lines,
  onChange,
  taxRate = DEFAULT_TAX_RATE,
}: {
  lines: MoneyLineItem[];
  onChange: (nextLines: MoneyLineItem[]) => void;
  taxRate?: number;
}) {
  const totals = useMemo(() => computeTotals(lines, taxRate), [lines, taxRate]);

  const addLine = () => {
    onChange([
      ...(lines ?? []),
      { id: uid(), label: "", amount: 0 },
    ]);
  };

  const removeLine = (id: string) => {
    onChange((lines ?? []).filter((l) => l.id !== id));
  };

  const updateLine = (id: string, patch: Partial<MoneyLineItem>) => {
    onChange(
      (lines ?? []).map((l) => (l.id === id ? { ...l, ...patch } : l))
    );
  };

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 14,
        gap: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "900" }}>Money</Text>

        <Pressable
          onPress={addLine}
          hitSlop={10}
          style={({ pressed }) => ({
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderRadius: 999,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            backgroundColor: pressed ? colors.cardPressed : colors.card2,
            borderWidth: 1,
            borderColor: colors.border,
          })}
        >
          <Ionicons name="add" size={18} color={colors.text} />
          <Text style={{ color: colors.text, fontWeight: "900" }}>Add line</Text>
        </Pressable>
      </View>

      {(lines ?? []).length === 0 ? (
        <Text style={{ color: colors.mutedText }}>
          Add line items for labor/materials. Tax (7%) will be added automatically.
        </Text>
      ) : (
        <View style={{ gap: 10 }}>
          {(lines ?? []).map((line) => (
            <View
              key={line.id}
              style={{
                flexDirection: "row",
                gap: 10,
                alignItems: "center",
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.mutedText, fontWeight: "800", marginBottom: 6 }}>
                  Description
                </Text>
                <TextInput
                  value={line.label}
                  onChangeText={(t) => updateLine(line.id, { label: t })}
                  placeholder="Labor / Materials / Service call..."
                  placeholderTextColor={colors.mutedText}
                  style={{
                    backgroundColor: colors.bg,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    color: colors.text,
                    fontWeight: "800",
                  }}
                />
              </View>

              <View style={{ width: 120 }}>
                <Text style={{ color: colors.mutedText, fontWeight: "800", marginBottom: 6 }}>
                  Amount
                </Text>
                <TextInput
                  value={String(line.amount ?? 0)}
                  onChangeText={(t) => updateLine(line.id, { amount: moneyFromText(t) })}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.mutedText}
                  style={{
                    backgroundColor: colors.bg,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    color: colors.text,
                    fontWeight: "900",
                    textAlign: "right",
                  }}
                />
              </View>

              <Pressable
                onPress={() => removeLine(line.id)}
                hitSlop={10}
                style={({ pressed }) => ({
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: pressed ? colors.cardPressed : colors.card2,
                  borderWidth: 1,
                  borderColor: colors.border,
                  marginTop: 22,
                })}
              >
                <Ionicons name="trash" size={18} color={colors.text} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {/* Totals */}
      <View style={{ gap: 6, paddingTop: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: colors.mutedText, fontWeight: "800" }}>Subtotal</Text>
          <Text style={{ color: colors.text, fontWeight: "900" }}>{formatMoney(totals.subtotal)}</Text>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: colors.mutedText, fontWeight: "800" }}>Sales tax (7%)</Text>
          <Text style={{ color: colors.text, fontWeight: "900" }}>{formatMoney(totals.tax)}</Text>
        </View>

        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />

        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: colors.text, fontWeight: "900" }}>Total</Text>
          <Text style={{ color: colors.text, fontWeight: "900" }}>{formatMoney(totals.total)}</Text>
        </View>
      </View>
    </View>
  );
}
