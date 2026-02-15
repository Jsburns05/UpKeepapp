// app/_layout.tsx

import { Stack } from "expo-router";
import "react-native-gesture-handler";

import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import React from "react";

export default function RootLayout() {
  const [loaded] = useFonts({
    ...Ionicons.font,
  });

  // Prevent rendering until icon font loads (fixes missing icons on web export)
  if (!loaded) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(drawer)" />
    </Stack>
  );
}
