import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet } from "react-native";

// TASK 07: implement the folder view.
// Show breadcrumbs, subfolders, notes, and folder actions (new note, new folder, rename, delete).
// Folder routes use stable IDs; nested folders push another /folder/[id] route.
// A missing folder replaces with "/" and refreshes the full notes/folders snapshot.
export default function FolderScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();

    return (
        <ThemedView style={styles.container}>
            <ThemedText type="title">Folder</ThemedText>
            <ThemedText>id: {id}</ThemedText>
            <ThemedText>Task 07 implements the folder contents and folder CRUD UI.</ThemedText>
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
