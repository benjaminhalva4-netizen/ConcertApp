import { Text, type TextProps, type TextStyle } from "react-native";
import { colors, fonts } from "@/theme";

export type Variant = "display" | "title" | "heading" | "body" | "label" | "caption";

const styles: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  title: { fontFamily: fonts.displaySemi, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.displaySemi, fontSize: 17, lineHeight: 22, letterSpacing: -0.1 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.bodySemi, fontSize: 13.5, lineHeight: 18 },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 17 },
};

interface Props extends TextProps {
  variant?: Variant;
  dim?: boolean;
  faint?: boolean;
  color?: string;
}

export function AppText({ variant = "body", dim, faint, color, style, ...rest }: Props) {
  return (
    <Text
      {...rest}
      style={[styles[variant], { color: color ?? (faint ? colors.textFaint : dim ? colors.textDim : colors.text) }, style]}
    />
  );
}
