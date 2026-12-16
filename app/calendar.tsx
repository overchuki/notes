import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { StyleSheet } from "react-native";

// TASK 09: implement the Calendar tab.
// Month grid + selected-day list of notes/reminders; reminder picker and notifications.
export default function CalendarScreen() {
    return (
        <ThemedView style={styles.container}>
            <ThemedText type="title">Calendar</ThemedText>
            <ThemedText>Task 09 implements the real calendar view and reminders.</ThemedText>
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
