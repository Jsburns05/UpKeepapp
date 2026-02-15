// app/(drawer)/_layout.tsx
import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import { Drawer } from "expo-router/drawer";
import React from "react";
import { Pressable, useWindowDimensions } from "react-native";

import { HeaderLogo } from "../../src/components/HeaderLogo";
import { colors } from "../../src/theme/colors";

type IoniconName = keyof typeof Ionicons.glyphMap;

function drawerIcon(name: IoniconName) {
  return ({ color, size }: { color: string; size: number }) => (
    <Ionicons name={name} size={size} color={color} />
  );
}

// ✅ truly hide from drawer (native + web)
const HIDE_FROM_DRAWER = {
  drawerLabel: () => null,
  title: "",
  drawerIcon: () => null,
  drawerItemStyle: {
    height: 0,
    marginVertical: 0,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
} as const;

export default function DrawerLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();

  const isDashboard =
    pathname === "/" || pathname === "/(drawer)" || pathname === "/(drawer)/index";

  // ✅ keep drawer open on desktop/tablet, slide on mobile
  const isWide = width >= 1024;
  const drawerType = isWide ? "permanent" : "front";

  return (
    <Drawer
      screenOptions={{
        drawerType,
        drawerHideStatusBarOnOpen: true,

        headerTitle: () => <HeaderLogo />,
        headerTitleAlign: "center",
        headerStyle: { backgroundColor: colors.ink, height: 80 },
        headerTintColor: "white",
        headerTitleStyle: { fontWeight: "800" },

        sceneContainerStyle: { backgroundColor: colors.bg },

        drawerStyle: {
          backgroundColor: colors.ink,
          width: isWide ? 280 : undefined,
        },
        drawerActiveTintColor: colors.brand,
        drawerInactiveTintColor: colors.mutedText,
        drawerLabelStyle: { fontWeight: "600" },

        // ✅ Home icon (except Dashboard). Hide it on permanent drawer if you want.
        headerRight: () =>
          isDashboard ? null : (
            <Pressable
              onPress={() => router.replace("/(drawer)")}
              hitSlop={10}
              style={({ pressed }) => ({
                marginRight: 16,
                opacity: pressed ? 0.6 : 1,
              })}
              accessibilityRole="button"
              accessibilityLabel="Home"
            >
              <Ionicons name="home" size={22} color="white" />
            </Pressable>
          ),
      }}
    >
      {/* ✅ visible drawer items */}
      <Drawer.Screen
        name="index"
        options={{ title: "Dashboard", drawerIcon: drawerIcon("grid") }}
      />
      <Drawer.Screen
        name="jobs"
        options={{ title: "Work Orders", drawerIcon: drawerIcon("briefcase") }}
      />
      <Drawer.Screen
        name="customers"
        options={{ title: "Customers", drawerIcon: drawerIcon("people") }}
      />
      <Drawer.Screen
        name="calendar"
        options={{ title: "Schedule", drawerIcon: drawerIcon("calendar") }}
      />
      <Drawer.Screen
        name="settings"
        options={{ title: "Settings", drawerIcon: drawerIcon("settings") }}
      />
      <Drawer.Screen
        name="export"
        options={{ title: "Export", drawerIcon: drawerIcon("download") }}
      />

      {/* ❌ hidden (still navigable by router.push) */}
      <Drawer.Screen name="add-customer" options={HIDE_FROM_DRAWER} />
      <Drawer.Screen name="work-order/new" options={HIDE_FROM_DRAWER} />
      <Drawer.Screen name="work-order/[id]" options={HIDE_FROM_DRAWER} />
      <Drawer.Screen name="work-order/[id]/signature" options={HIDE_FROM_DRAWER} />
      <Drawer.Screen name="invoice/[id]" options={HIDE_FROM_DRAWER} />
    </Drawer>
  );
}
