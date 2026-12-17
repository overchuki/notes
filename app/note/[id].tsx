import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { ThemedText } from "@/components/ThemedText";
import { ThemedTextInput } from "@/components/ThemedTextInput";
import { ThemedView } from "@/components/ThemedView";
import {
    noteActionsKey,
    usePublishNoteBarState,
    useRegisterScreenActions,
    type BarActionHandlers,
} from "@/components/nav/NavStateContext";
import {
    NAV_BAR_COMPACT_HEIGHT,
    NAV_TEST_IDS,
    goBackOrHome,
    type NoteBarState,
    type NoteMode,
} from "@/constants/nav";
import { useBarInsets } from "@/hooks/useBarInsets";

// TASK 06: implement the single note screen.
// - New notes arrive with ?new=1 (and optionally &folderId=...) and start in edit mode.
// - Existing notes start in view mode; the floating bar's edit icon switches to edit.
// - Existing notes must load by ID before rendering. A missing or unreadable note
//   replaces with "/" and refreshes the full notes/folders snapshot; never render
//   stale content or leave the invalid ID selectable.
// - Auto-save/validation/folder assignment/reminder actions are wired here.
function NoteScreenContent() {
    const { id, new: isNewParam, folderId } = useLocalSearchParams<{
        id: string;
        new?: string;
        folderId?: string;
    }>();
    const isNew = isNewParam === "1";
    const [mode, setMode] = useState<NoteMode>(isNew ? "edit" : "view");
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const { top, compact, screenBottomPadding } = useBarInsets();

    // Stub save state; task 06 replaces this with the debounced auto-save state machine.
    const barState = useMemo<NoteBarState>(
        () => ({
            noteId: id,
            mode,
            isNew,
            saveState: "idle",
            savedAt: null,
        }),
        [id, isNew, mode],
    );
    usePublishNoteBarState(barState);

    const actions = useMemo<BarActionHandlers>(
        () => ({
            back: () => {
                // TASK 06: flush pending save before leaving edit mode.
                goBackOrHome(router);
            },
            edit: () => setMode("edit"),
            done: () => {
                // TASK 06: flush the pending save, then switch to view. The
                // first successful save (in auto-save) must stamp `savedAt`
                // and clear `new=1`; the bar latches the revealed edit
                // actions on `savedAt`, so done must not wait for that.
                setMode("view");
            },
            retry: () => {
                // TASK 06: re-run the failed save keeping the current draft.
                // Registered so the bar's error-state save status is a real
                // button; unreachable until auto-save publishes `error`.
            },
            reminder: () => {
                // TASK 09: open reminder picker / toggle reminder.
            },
            star: () => {
                // TASK 05/06: partial update of `important` so editor snapshots cannot overwrite it.
            },
            delete: () => {
                Alert.alert("Delete note?", "This cannot be undone.", [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Delete",
                        style: "destructive",
                        onPress: () => {
                            // TASK 05/06: cancel pending auto-save, delete via
                            // the model, cancel the reminder, refresh the
                            // snapshot, then navigate back. Intentionally a
                            // no-op for now: navigating back here would fake
                            // a deletion that never happened.
                        },
                    },
                ]);
            },
        }),
        [],
    );
    useRegisterScreenActions(noteActionsKey(id), actions);

    const modeLabel = isNew && mode === "edit" ? "edit (new)" : mode;

    if (mode === "edit") {
        return (
            <ThemedView testID={NAV_TEST_IDS.screens.note} style={styles.container}>
                <KeyboardAwareScrollView
                    testID="note-editor"
                    style={styles.scroll}
                    bottomOffset={compact ? NAV_BAR_COMPACT_HEIGHT + 16 : 16}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={[
                        styles.content,
                        styles.editorContent,
                        {
                            paddingTop: top + 16,
                            // `screenBottomPadding` already includes the
                            // (compact or full) bar height; the keyboard
                            // inset itself is handled by
                            // KeyboardAwareScrollView + `bottomOffset`.
                            paddingBottom: screenBottomPadding,
                        },
                    ]}
                >
                    <ThemedText type="title">{isNew ? "New note" : "Edit note"}</ThemedText>
                    <ThemedText>id: {id}</ThemedText>
                    <ThemedText>mode: {modeLabel}</ThemedText>
                    {folderId ? <ThemedText>folder: {folderId}</ThemedText> : null}
                    <ThemedTextInput
                        testID="note-title-input"
                        placeholder="Title"
                        accessibilityLabel="Title"
                        type="title"
                        value={title}
                        onChangeText={setTitle}
                        style={styles.titleInput}
                    />
                    <ThemedTextInput
                        testID="note-content-input"
                        placeholder="Note"
                        accessibilityLabel="Note"
                        multiline
                        value={content}
                        onChangeText={setContent}
                        textAlignVertical="top"
                        style={styles.contentInput}
                    />
                </KeyboardAwareScrollView>
            </ThemedView>
        );
    }

    return (
        <ThemedView testID={NAV_TEST_IDS.screens.note} style={styles.container}>
            <ScrollView
                style={styles.scroll}
                contentContainerStyle={[
                    styles.content,
                    {
                        paddingTop: top + 16,
                        paddingBottom: screenBottomPadding,
                    },
                ]}
            >
                <ThemedText type="title">{title.trim() || "Untitled"}</ThemedText>
                <ThemedText>{content || "No content yet."}</ThemedText>
                <ThemedText>id: {id}</ThemedText>
                <ThemedText>mode: {modeLabel}</ThemedText>
                {folderId ? <ThemedText>folder: {folderId}</ThemedText> : null}
                <ThemedText>
                    Task 06 implements view/edit, auto-save, and the floating bar actions.
                </ThemedText>
            </ScrollView>
        </ThemedView>
    );
}

/**
 * Keying the content by note ID remounts it when the route params are
 * reused for a different note, so `mode`/`title`/`content` (initialized
 * from mount-time params) can never leak across notes. Clearing `new=1`
 * after the first save keeps the same ID, so it does not remount.
 */
export default function NoteScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    return <NoteScreenContent key={id} />;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scroll: {
        flex: 1,
    },
    content: {
        paddingHorizontal: 16,
        gap: 8,
    },
    editorContent: {
        flexGrow: 1,
    },
    titleInput: {
        marginTop: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: "#cccccc8a",
        overflow: "visible",
    },
    contentInput: {
        minHeight: 160,
        flex: 1,
    },
});
