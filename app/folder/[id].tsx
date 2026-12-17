import { router, useLocalSearchParams, type Href } from "expo-router";
import { useMemo } from "react";
import { Alert, ScrollView, StyleSheet } from "react-native";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import {
    folderActionsKey,
    useRegisterScreenActions,
    type BarActionHandlers,
} from "@/components/nav/NavStateContext";
import { NAV_TEST_IDS, ROUTES, goBackOrHome } from "@/constants/nav";
import { useBarInsets } from "@/hooks/useBarInsets";
import { createUuid } from "@/utils/id";

// TASK 07: implement the folder view.
// Show breadcrumbs, subfolders, notes, and folder actions (new note, new folder, rename, delete).
// Folder routes use stable IDs; nested folders push another /folder/[id] route.
// A missing folder replaces with "/" and refreshes the full notes/folders snapshot.
export default function FolderScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { top, screenBottomPadding } = useBarInsets();

    const actions = useMemo<BarActionHandlers>(
        () => ({
            back: () => goBackOrHome(router),
            "new-note": () => {
                router.push(ROUTES.newNote(createUuid(), id) as Href);
            },
            // TASK 05/07: folder create/rename modals and destructive confirmation.
            "new-folder": () => {},
            "rename-folder": () => {},
            "delete-folder": () => {
                Alert.alert("Delete folder?", "This cannot be undone.", [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Delete",
                        style: "destructive",
                        onPress: () => {
                            // TASK 05/07: block non-empty folders by default,
                            // cascade only via the strong override
                            // confirmation, refresh the snapshot, then
                            // navigate back. Intentionally a no-op for now:
                            // navigating back here would fake a deletion
                            // that never happened.
                        },
                    },
                ]);
            },
        }),
        [id],
    );
    useRegisterScreenActions(folderActionsKey(id), actions);

    return (
        <ThemedView testID={NAV_TEST_IDS.screens.folder} style={styles.container}>
            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    { paddingTop: top + 16, paddingBottom: screenBottomPadding },
                ]}
            >
                <ThemedText type="title">Folder</ThemedText>
                <ThemedText>id: {id}</ThemedText>
                <ThemedText>Task 07 implements the folder contents and folder CRUD UI.</ThemedText>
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
