import { ThemedTextInput } from "@/components/ThemedTextInput";
import { ThemedView } from "@/components/ThemedView";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";

export default function AddNoteScreen() {
    return (
        <KeyboardAvoidingView
            style={styles.keyboardView}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                <ThemedView style={styles.container}>
                    <ThemedTextInput
                        placeholder="Title"
                        type="title"
                        multiline
                        style={[styles.inputs, styles.titleInput]}
                    />
                    <ThemedTextInput
                        placeholder="Note"
                        multiline
                        style={[styles.inputs, styles.contentInput]}
                        onContentSizeChange={(e) => {}}
                    />
                </ThemedView>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    keyboardView: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
    },
    container: {
        display: "flex",
        flexDirection: "column",
        gap: 2,
        paddingHorizontal: 16,
        flex: 1,
    },
    inputs: {
        width: "100%",
        backgroundColor: "inherit",
    },
    titleInput: {
        marginTop: 16,
        borderBottomWidth: 0.5,
        borderBottomColor: "#cccccc8a",
        overflow: "visible",
    },
    contentInput: {
        flex: 1,
        textAlignVertical: "top",
    },
});
