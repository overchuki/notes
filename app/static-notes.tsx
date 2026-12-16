import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { StyleSheet } from "react-native";

// TASK 10: implement read-only static notes.
// Opened from the Files action slot; no persistence or editing.
export default function StaticNotesScreen() {
    return (
        <ThemedView style={styles.container}>
            <ThemedText type="title">Static notes</ThemedText>
            <ThemedText>Task 10 implements the read-only sample notes screen.</ThemedText>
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
