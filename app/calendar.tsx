import { ScrollView, StyleSheet } from "react-native";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { NAV_TEST_IDS } from "@/constants/nav";
import { useBarInsets } from "@/hooks/useBarInsets";

// TASK 10: implement the Calendar tab.
// Month grid + selected-day list of notes/reminders; reminder picker and
// notifications. The bar's + button creates a new note from Calendar.
export default function CalendarScreen() {
    const { top, screenBottomPadding } = useBarInsets();

    return (
        <ThemedView testID={NAV_TEST_IDS.screens.calendar} style={styles.container}>
            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    { paddingTop: top + 16, paddingBottom: screenBottomPadding },
                ]}
            >
                <ThemedText type="title">Calendar</ThemedText>
                <ThemedText>Task 10 implements the real calendar view and reminders.</ThemedText>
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
        gap: 8,
    },
});
