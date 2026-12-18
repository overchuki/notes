import { ScrollView, StyleSheet } from "react-native";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { NAV_TEST_IDS } from "@/constants/nav";
import { useBarInsets } from "@/hooks/useBarInsets";

// TASK 07: implement the Files tab.
// List notes and folders from the latest full snapshot; folder and note taps
// navigate to /folder/[id] and /note/[id]. Root folder creation lives in the
// Files tab content; the bar's + button creates a new note directly.
export default function FilesScreen() {
    const { top, screenBottomPadding } = useBarInsets();

    return (
        <ThemedView testID={NAV_TEST_IDS.screens.files} style={styles.container}>
            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    { paddingTop: top + 16, paddingBottom: screenBottomPadding },
                ]}
            >
                <ThemedText type="title">Files</ThemedText>
                <ThemedText>Task 07 implements the notes and folders list.</ThemedText>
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
