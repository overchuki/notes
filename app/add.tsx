import { ThemedTextInput } from "@/components/ThemedTextInput";
import { ThemedView } from "@/components/ThemedView";
import { StyleSheet } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";

export default function AddNoteScreen() {
    return (
        // TODO: figure out scrolling
        <KeyboardAwareScrollView
            style={styles.scrollView}
            innerRef={(ref) => {
                this.scroll = ref;
            }}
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
        </KeyboardAwareScrollView>
    );
}

const styles = StyleSheet.create({
    scrollView: {
        padding: 0,
        height: "100%",
    },
    container: {
        display: "flex",
        flexDirection: "column",
        gap: 2,
        paddingHorizontal: 16,
        height: "100%",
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
