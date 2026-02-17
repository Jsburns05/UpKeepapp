// app/(drawer)/work-order/[id]/signature.tsx
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import SignatureScreen from "react-native-signature-canvas";

import { getWorkOrderById, updateWorkOrder } from "../../../../src/storage/workOrders";
import { colors } from "../../../../src/theme/colors";
import { PAGE_PAD, ui } from "../../../../src/theme/ui";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function todayYmd() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export default function WorkOrderSignatureScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const sigRef = useRef<any>(null);
  const [saving, setSaving] = useState(false);

  const onPressSave = useCallback(() => {
    // ✅ Android: this is the most reliable way to trigger onOK
    sigRef.current?.readSignature?.();
  }, []);

  const onPressClear = useCallback(() => {
    sigRef.current?.clearSignature?.();
  }, []);

  const onOK = useCallback(
    async (signatureDataUrl: string) => {
      if (!id) return;

      if (!signatureDataUrl || typeof signatureDataUrl !== "string" || !signatureDataUrl.startsWith("data:image")) {
        Alert.alert("Signature", "Could not capture signature. Please try again.");
        return;
      }

      try {
        setSaving(true);

        const wo = await getWorkOrderById(String(id));
        if (!wo) {
          Alert.alert("Not found", "Work order no longer exists.");
          router.back();
          return;
        }

        await updateWorkOrder(String(id), {
          customerSignature: signatureDataUrl,
          // keep typed name/date if already set
          customerSignedName: (wo as any)?.customerSignedName ?? (wo as any)?.customerName ?? undefined,
          customerSignedDate: (wo as any)?.customerSignedDate ?? todayYmd(),
          updatedAt: new Date().toISOString(),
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

  const webStyle = `
    html, body {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      overflow: hidden;
      background: #ffffff;
      -webkit-user-select: none;
      user-select: none;
    }
    .m-signature-pad {
      position: fixed;
      inset: 0;
      display: flex;
      flex-direction: column;
      box-shadow: none;
      border: none;
      background: #ffffff;
    }
    .m-signature-pad--body {
      flex: 1;
      border: none;
    }
    canvas {
      width: 100% !important;
      height: 100% !important;
    }
    .m-signature-pad--footer {
      display: none;
    }
  `;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: "Customer Signature" }} />

      {/* ✅ Native buttons (Android-safe) */}
      <View style={{ paddingHorizontal: PAGE_PAD, paddingTop: 12, paddingBottom: 10, gap: 10, flexDirection: "row" }}>
        <Pressable onPress={() => router.back()} style={[ui.buttonGhost, { flex: 1 }]}>
          <Text style={ui.buttonGhostText}>Cancel</Text>
        </Pressable>

        <Pressable
          onPress={onPressClear}
          style={[ui.buttonGhost, { flex: 1, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }]}
        >
          <Text style={[ui.buttonGhostText, { color: colors.danger }]}>Clear</Text>
        </Pressable>

        <Pressable
          onPress={onPressSave}
          disabled={saving}
          style={[ui.buttonPrimary, { flex: 1, opacity: saving ? 0.6 : 1 }]}
        >
          <Text style={ui.buttonPrimaryText}>{saving ? "Saving..." : "Save"}</Text>
        </Pressable>
      </View>

      <Text style={{ color: colors.mutedText, fontSize: 12, paddingHorizontal: PAGE_PAD, paddingBottom: 10 }}>
        Sign below, then tap <Text style={{ color: colors.text, fontWeight: "900" }}>Save</Text>.
      </Text>

      {/* ✅ Give Android a hard container with overflow hidden */}
      <View
        style={{
          flex: 1,
          marginHorizontal: PAGE_PAD,
          marginBottom: PAGE_PAD,
          borderRadius: 16,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
        }}
      >
        <SignatureScreen
          ref={sigRef}
          onOK={onOK}
          onEmpty={() => Alert.alert("Signature", "Please sign before saving.")}
          webStyle={webStyle}
          autoClear={false}
          backgroundColor="#ffffff"
          // Android sometimes needs a tiny delay on load; leaving props minimal helps stability
          descriptionText=""
        />
      </View>
    </View>
  );
}
