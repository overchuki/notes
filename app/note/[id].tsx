import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet } from "react-native";

// TASK 06: implement the single note screen.
// - New notes arrive with ?new=1 (and optionally &folderId=...) and start in edit mode.
// - Existing notes start in view mode; the floating bar's edit icon switches to edit.
// - Existing notes must load by ID before rendering. A missing or unreadable note
//   replaces with "/" and refreshes the full notes/folders snapshot; never render
//   stale content or leave the invalid ID selectable.
// - Auto-save/validation/folder assignment/reminder actions are wired here.
export default function NoteScreen() {
    const { id, new: isNew, folderId } = useLocalSearchParams<{
        id: string;
        new?: string;
        folderId?: string;
    }>();

    return (
        <ThemedView style={styles.container}>
            <ThemedText type="title">Note</ThemedText>
            <ThemedText>id: {id}</ThemedText>
            <ThemedText>mode: {isNew ? "edit (new)" : "view"}</ThemedText>
            {folderId ? <ThemedText>folder: {folderId}</ThemedText> : null}
            <ThemedText>Task 06 implements view/edit, auto-save, and the floating bar actions.</ThemedText>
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
