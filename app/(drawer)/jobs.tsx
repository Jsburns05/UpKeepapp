import { useFocusEffect } from "@react-navigation/native";
import { useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { WorkOrder } from "../../src/data/types";
import { loadWorkOrders, seedWorkOrdersIfEmpty } from "../../src/storage/workOrders";
import { colors } from "../../src/theme/colors";
import { ui } from "../../src/theme/ui";

function statusLabel(s: WorkOrder["status"]) {
  if (s === "scheduled") return "Scheduled";
  if (s === "in-progress") return "In Progress";
  return "Complete";
}

export default function JobsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<WorkOrder[]>([]);

  const refresh = useCallback(async () => {
    await seedWorkOrdersIfEmpty();
    const all = await loadWorkOrders();
    setItems(all);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  return (
    <View style={[ui.screen, { gap: 12 }]}>
      {/* Header row */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={ui.h1}>Work Orders</Text>

        <Pressable
  onPress={() => router.push("/(drawer)/work-order/new")}
  style={[
    ui.badge,
    {
      borderColor: colors.success,
    },
  ]}
>
  <Text
    style={[
      ui.badgeText,
      {
        color: colors.success,
      },
    ]}
  >
    + Add
  </Text>
</Pressable>

      </View>

      <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 24 }}>
        {items.length === 0 ? (
          <Text style={{ color: colors.mutedText }}>No work orders yet.</Text>
        ) : (
          items.map((wo) => (
            <Pressable
              key={wo.id}
              onPress={() => router.push(`/(drawer)/work-order/${wo.id}`)}
              style={[ui.card, { gap: 6 }]}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 16, fontWeight: "800", color: colors.text, flexShrink: 1 }}>
                  {wo.title}
                </Text>

                <View
                  style={[
                    ui.badge,
                    wo.status === "in-progress"
                      ? { borderColor: colors.brand }
                      : wo.status === "complete"
                      ? { borderColor: colors.success }
                      : null,
                  ]}
                >
                  <Text
                    style={[
                      ui.badgeText,
                      wo.status === "in-progress"
                        ? { color: colors.brand }
                        : wo.status === "complete"
                        ? { color: colors.success }
                        : { color: colors.mutedText },
                    ]}
                  >
                    {statusLabel(wo.status)}
                  </Text>
                </View>
              </View>

              {!!wo.customerName && (
                <Text style={{ color: colors.text }}>
                  <Text style={{ color: colors.mutedText }}>Customer: </Text>
                  {wo.customerName}
                </Text>
              )}

              <Text style={{ color: colors.mutedText, fontSize: 12 }}>Updated: {wo.updatedAt}</Text>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}
