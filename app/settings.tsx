import { Appearance, ScrollView, StyleSheet, Switch } from "react-native";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { NAV_TEST_IDS } from "@/constants/nav";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useBarInsets } from "@/hooks/useBarInsets";

// TASK 11: implement Settings.
// Theme toggle lives here; add defaults/about in task 11.
export default function SettingsScreen() {
    const { top, screenBottomPadding } = useBarInsets();
    const colorScheme = useColorScheme();

    return (
        <ThemedView testID={NAV_TEST_IDS.screens.settings} style={styles.container}>
            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    { paddingTop: top + 16, paddingBottom: screenBottomPadding },
                ]}
            >
                <ThemedText type="title">Settings</ThemedText>
                <ThemedText>Task 11 implements theme, defaults, and about.</ThemedText>
                <ThemedView style={styles.row}>
                    <ThemedText type="defaultSemiBold">Dark mode</ThemedText>
                    <Switch
                        testID="settings-theme-toggle"
                        accessibilityLabel="Dark mode"
                        value={colorScheme === "dark"}
                        onValueChange={() => {
                            Appearance.setColorScheme(
                                Appearance.getColorScheme() === "dark" ? "light" : "dark",
                            );
                        }}
                    />
                </ThemedView>
            </ScrollView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        paddingHorizontal: 16,
        gap: 12,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
    },
});
