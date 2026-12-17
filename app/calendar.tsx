import { useMemo } from "react";
import { ScrollView, StyleSheet } from "react-native";

import {
    CALENDAR_ACTIONS_KEY,
    useRegisterScreenActions,
    type BarActionHandlers,
} from "@/components/nav/NavStateContext";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { NAV_TEST_IDS } from "@/constants/nav";
import { useBarInsets } from "@/hooks/useBarInsets";

// TASK 09: implement the Calendar tab.
// Month grid + selected-day list of notes/reminders; reminder picker and notifications.
export default function CalendarScreen() {
    const { top, screenBottomPadding } = useBarInsets();

    const actions = useMemo<BarActionHandlers>(
        () => ({
            // TASK 09: select/scroll to today in the month grid and refresh
            // the selected-day list. Registered now so the bar's calendar
            // action slot is wired (and testable) in the task 01 shell.
            today: () => {},
        }),
        [],
    );
    useRegisterScreenActions(CALENDAR_ACTIONS_KEY, actions);

    return (
        <ThemedView testID={NAV_TEST_IDS.screens.calendar} style={styles.container}>
            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    { paddingTop: top + 16, paddingBottom: screenBottomPadding },
                ]}
            >
                <ThemedText type="title">Calendar</ThemedText>
                <ThemedText>Task 09 implements the real calendar view and reminders.</ThemedText>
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
