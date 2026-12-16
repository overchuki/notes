import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { StyleSheet } from "react-native";

// TASK 11: implement Settings.
// Move the dark-mode toggle here, add defaults/about, and keep the bar in tab mode.
export default function SettingsScreen() {
    return (
        <ThemedView style={styles.container}>
            <ThemedText type="title">Settings</ThemedText>
            <ThemedText>Task 11 implements theme, defaults, and about.</ThemedText>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        gap: 8,
        padding: 16,
    },
});
