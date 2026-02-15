import { Text, TextProps } from "react-native";
import { colors } from "../theme/colors";

export function AppText(props: TextProps) {
  return (
    <Text
      {...props}
      style={[
        { color: colors.text }, // default white
        props.style,
      ]}
    />
  );
}
