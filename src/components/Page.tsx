// src/components/Page.tsx
import React from "react";
import { ScrollView, View } from "react-native";
import { colors } from "../theme/colors";
import { PAGE_PAD, ui } from "../theme/ui";

export function Page({
  children,
  bottomPad = 24,
  scroll = true,
}: {
  children: React.ReactNode;
  bottomPad?: number;
  scroll?: boolean;
}) {
  if (!scroll) {
    return (
      <View style={[{ flex: 1, backgroundColor: colors.bg }, ui.page, ui.pageWeb]}>
        {children}
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[ui.page, ui.pageWeb, { paddingBottom: PAGE_PAD + bottomPad }]}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}
