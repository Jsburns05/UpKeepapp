// ✅ Add this new route so signature capture works:
// app/(drawer)/work-order/[id]/signature.tsx
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import SignatureScreen from "react-native-signature-canvas";

import { getWorkOrderById, updateWorkOrder } from "../../../../src/storage/workOrders";
import { colors } from "../../../../src/theme/colors";
import { ui } from "../../../../src/theme/ui";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export default function WorkOrderSignatureScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const sigRef = useRef<any>(null);
  const [saving, setSaving] = useState(false);

  const onOK = useCallback(
    async (signatureDataUrl: string) => {
      if (!id) return;

      try {
        setSaving(true);

        const wo = await getWorkOrderById(String(id));
        if (!wo) {
          Alert.alert("Not found", "Work order no longer exists.");
          router.back();
          return;
        }

        const d = new Date();
        const ymd = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

        await updateWorkOrder(String(id), {
          customerSignature: signatureDataUrl,
          customerSignedName: (wo as any)?.customerName ?? undefined,
          customerSignedDate: ymd,
        } as any);

        router.back();
      } catch (e: any) {
        Alert.alert("Save failed", e?.message ?? "Unknown error");
      } finally {
        setSaving(false);
      }
    },
    [id, router]
  );

  return (
    <View style={[ui.screen, { padding: 0 }]}>
      <Stack.Screen options={{ title: "Customer Signature" }} />

      <View style={{ padding: 14, gap: 10 }}>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable onPress={() => router.back()} style={[ui.buttonGhost, { flex: 1 }]}>
            <Text style={ui.buttonGhostText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() => sigRef.current?.clearSignature?.()}
            style={({ pressed }) => ({
              flex: 1,
              paddingVertical: 12,
              borderRadius: 12,
              alignItems: "center",
              backgroundColor: pressed ? colors.cardPressed : colors.card,
              borderWidth: 1,
              borderColor: colors.border,
            })}
          >
            <Text style={{ color: colors.text, fontWeight: "900" }}>Clear</Text>
          </Pressable>
        </View>

        <Text style={{ color: colors.mutedText, fontSize: 12 }}>
          Sign below, then tap “Save” on the pad.
        </Text>
      </View>

      <View style={{ flex: 1, borderTopWidth: 1, borderTopColor: colors.border }}>
        <SignatureScreen
          ref={sigRef}
          onOK={onOK}
          onEmpty={() => Alert.alert("Signature", "Please sign before saving.")}
          descriptionText=""
          clearText="Clear"
          confirmText={saving ? "Saving..." : "Save"}
          webStyle={`
            .m-signature-pad { box-shadow: none; border: none; }
            .m-signature-pad--body { border: none; }
            .m-signature-pad--footer { display: flex; gap: 8px; padding: 10px; }
            .m-signature-pad--footer .button { font-size: 16px; }
          `}
          autoClear={false}
          backgroundColor="white"
        />
      </View>
    </View>
  );
}
