// src/theme/ui.ts
import { Platform, StyleSheet } from "react-native";
import { colors } from "./colors";

export const PAGE_PAD = 16;
export const MAX_WIDTH = 980;

/** ---- responsive grid helpers ---- */
export const BREAKPOINTS = {
  tablet: 768,
  desktop: 1100,
};

export function getGridColumns(width: number) {
  // 1 col phone, 2 col tablet, 3 col desktop
  if (width >= BREAKPOINTS.desktop) return 3;
  if (width >= BREAKPOINTS.tablet) return 2;
  return 1;
}

export function gridStyles(width: number, gap = 12) {
  const cols = getGridColumns(width);
  return gridStylesWithCols(cols, gap);
}

export function gridStylesWithCols(cols: number, gap = 12) {
  const safeCols = Math.max(1, Math.min(cols, 6));
  return {
    cols: safeCols,
    gap,
    container: {
      flexDirection: "row" as const,
      flexWrap: "wrap" as const,
      marginHorizontal: -gap / 2,
    },
    item: {
      width: `${100 / safeCols}%`,
      paddingHorizontal: gap / 2,
      paddingVertical: gap / 2,
    },
  };
}

export const ui = StyleSheet.create({
  // For ScrollView contentContainerStyle
  page: {
    flexGrow: 1,
    width: "100%",
    paddingHorizontal: PAGE_PAD,
    paddingTop: PAGE_PAD,
    paddingBottom: PAGE_PAD,
    backgroundColor: colors.bg,
  },

  // For an inner wrapper to center content on web
  pageWeb: Platform.select({
    web: { maxWidth: MAX_WIDTH, alignSelf: "center", width: "100%" },
    default: {},
  }),

  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: PAGE_PAD,
  },

  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
  },

  h1: { color: colors.text, fontSize: 26, fontWeight: "800" },
  label: { color: colors.text, fontWeight: "800" },

  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: 10,
    padding: 12,
    color: colors.text,
  },

  buttonPrimary: {
    backgroundColor: colors.ink,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonPrimaryText: { color: "white", fontWeight: "800" },

  buttonGhost: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonGhostText: { color: colors.text, fontWeight: "800" },

  buttonDanger: {
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.card,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonDangerText: { color: colors.danger, fontWeight: "800" },

  badge: {
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  badgeText: { fontWeight: "800", color: colors.text },
});
