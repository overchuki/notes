import { router } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet } from "react-native";

import {
    STATIC_NOTES_ACTIONS_KEY,
    useRegisterScreenActions,
    type BarActionHandlers,
} from "@/components/nav/NavStateContext";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { NAV_TEST_IDS, goBackOrHome } from "@/constants/nav";
import { useBarInsets } from "@/hooks/useBarInsets";

// TASK 10: implement read-only static notes.
// Opened from the Files action slot; no persistence or editing. The bar's
// optional "copy to my notes" action is owned by task 10.
export default function StaticNotesScreen() {
    const { top, screenBottomPadding } = useBarInsets();

    const actions = useMemo<BarActionHandlers>(
        () => ({
            back: () => goBackOrHome(router),
            // TASK 10: copy the selected static note into persisted notes
            // via the model and refresh the snapshot. Registered now so
            // the bar action is wired (and testable) in the task 01 shell.
            "copy-static-note": () => {},
        }),
        [],
    );
    useRegisterScreenActions(STATIC_NOTES_ACTIONS_KEY, actions);

    return (
        <ThemedView testID={NAV_TEST_IDS.screens.staticNotes} style={styles.container}>
            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    { paddingTop: top + 16, paddingBottom: screenBottomPadding },
                ]}
            >
                <ThemedText type="title">Static notes</ThemedText>
                <ThemedText>Task 10 implements the read-only sample notes screen.</ThemedText>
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
