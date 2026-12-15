import { StyleSheet, TextInput, type TextInputProps } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

export type ThemedTextInputProps = TextInputProps & {
    lightColor?: string;
    darkColor?: string;
    type?: "default" | "title";
};

export function ThemedTextInput({
    style,
    lightColor,
    darkColor,
    type = "default",
    ...otherProps
}: ThemedTextInputProps) {
    const color = useThemeColor({ light: lightColor, dark: darkColor }, "text");
    const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, "background");

    return (
        <TextInput
            style={[
                { color, backgroundColor },
                type === "default" ? styles.default : undefined,
                type === "title" ? styles.title : undefined,
                style,
            ]}
            {...otherProps}
        />
    );
}

const styles = StyleSheet.create({
    default: {
        fontSize: 16,
        lineHeight: 24,
    },
    title: {
        fontSize: 24,
        lineHeight: 32,
    },
});
