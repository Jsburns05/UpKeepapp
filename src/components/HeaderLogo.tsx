import React from "react";
import { Image, View } from "react-native";

export function HeaderLogo() {
  return (
    <View
      style={{
        height: 60,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Image
        source={require("../../assets/upkeep-logo.png")}
        style={{
          height: 200,
          width: 220,
          resizeMode: "contain",
        }}
        accessibilityLabel="UpKeep"
      />
    </View>
  );
}
