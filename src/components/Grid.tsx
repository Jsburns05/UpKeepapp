// src/components/Grid.tsx
import React, { useMemo } from "react";
import { View, useWindowDimensions } from "react-native";
import { gridStyles, gridStylesWithCols } from "../theme/ui";

export function Grid({
  children,
  gap = 12,
  // If provided, force a specific column count (e.g., 2 for stats)
  cols,
}: {
  children: React.ReactNode;
  gap?: number;
  cols?: number;
}) {
  const { width } = useWindowDimensions();

  const g = useMemo(() => {
    return cols ? gridStylesWithCols(cols, gap) : gridStyles(width, gap);
  }, [cols, gap, width]);

  return <View style={g.container}>{React.Children.map(children, (c, i) => <View key={i} style={g.item}>{c}</View>)}</View>;
}
