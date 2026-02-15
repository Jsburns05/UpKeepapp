import React from "react";
import { Text, View } from "react-native";
import { colors } from "../../src/theme/colors";
import { ui } from "../../src/theme/ui";

export default function SettingsScreen() {
  return (
    <View style={[ui.screen, { gap: 16 }]}>
      <Text style={ui.h1}>Settings</Text>

      <View style={ui.card}>
        <Text style={{ color: colors.mutedText, marginBottom: 4 }}>
          App Theme
        </Text>
        <Text style={{ color: colors.text }}>
          Dark Mode (Default)
        </Text>
      </View>

      <View style={ui.card}>
        <Text style={{ color: colors.mutedText, marginBottom: 4 }}>
          App Info
        </Text>
        <Text style={{ color: colors.text }}>
          UpKeep v1.0
          JMB Solutions LLC.
        </Text>
      </View>

     
    </View>
  );
}
