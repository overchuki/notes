/**
 * Navigation configuration shared by the route files and the floating bottom bar.
 * Task 00 owns these decisions; task 01 implements the bar.
 */

import type { ImperativeRouter } from "expo-router";

export const ROUTES = {
    files: "/",
    calendar: "/calendar",
    settings: "/settings",
    staticNotes: "/static-notes",
    note: (id: string) => `/note/${encodeURIComponent(id)}`,
    // Generate `id` with a UUID (task 04/05 use expo-crypto randomUUID) before calling.
    newNote: (id: string, folderId?: string | null) =>
        `/note/${encodeURIComponent(id)}?new=1${folderId ? `&folderId=${encodeURIComponent(folderId)}` : ""}`,
    folder: (id: string) => `/folder/${encodeURIComponent(id)}`,
} as const;

export type NoteMode = "view" | "edit";

export type NavMode = "tabs" | "note" | "folder" | "static-notes";

export type NavActionId =
    | "back"
    | "edit"
    | "done"
    | "reminder"
    | "star"
    | "delete"
    | "new-note"
    | "new-folder"
    | "rename-folder"
    | "delete-folder"
    | "copy-static-note";

export const NAV_TABS = [
    { id: "files", label: "Files", route: ROUTES.files, icon: "house.fill", iconOutline: "house" },
    { id: "calendar", label: "Calendar", route: ROUTES.calendar, icon: "calendar", iconOutline: "calendar" },
    { id: "settings", label: "Settings", route: ROUTES.settings, icon: "gearshape.fill", iconOutline: "gearshape" },
] as const;

export type NavTabId = (typeof NAV_TABS)[number]["id"];

export const NAV_ADD = { label: "New note", icon: "plus" } as const;

export const NAV_ACTION_SLOTS = {
    files: { id: "files-actions", label: "Static notes", icon: "doc.text", route: ROUTES.staticNotes },
    calendar: { id: "calendar-actions", label: "Today", icon: "calendar", route: null },
} as const;

export type NavActionSlot = (typeof NAV_ACTION_SLOTS)[keyof typeof NAV_ACTION_SLOTS];

export type SaveState = "idle" | "saving" | "saved" | "error";

/**
 * State the `/note/[id]` screen publishes to the floating bar. The screen owns
 * `mode` and `saveState`; the bar renders the matching action set.
 */
export type NoteBarState = {
    noteId: string;
    mode: NoteMode;
    isNew: boolean;
    saveState: SaveState;
    /** ISO timestamp of the last successful save. */
    savedAt: string | null;
};

export const NOTE_ACTIONS: Record<NoteMode, readonly NavActionId[]> = {
    view: ["back", "edit", "reminder", "star", "delete"],
    edit: ["back", "done", "reminder", "star", "delete"],
};

/** New, unsaved note: only back + save status until the first successful save. */
export const NEW_NOTE_ACTIONS: readonly NavActionId[] = ["back"];

export const FOLDER_ACTIONS: readonly NavActionId[] = [
    "back",
    "new-note",
    "new-folder",
    "rename-folder",
    "delete-folder",
];

export const STATIC_NOTE_ACTIONS: readonly NavActionId[] = ["back", "copy-static-note"];

export const NAV_ROUTE_RULES = [
    { pattern: /^\/$/, mode: "tabs" },
    { pattern: /^\/calendar$/, mode: "tabs" },
    { pattern: /^\/settings$/, mode: "tabs" },
    { pattern: /^\/note\/[^/]+$/, mode: "note" },
    { pattern: /^\/folder\/[^/]+$/, mode: "folder" },
    { pattern: /^\/static-notes$/, mode: "static-notes" },
] as const satisfies readonly { pattern: RegExp; mode: NavMode }[];

export function getNavMode(pathname: string): NavMode {
    return NAV_ROUTE_RULES.find((rule) => rule.pattern.test(pathname))?.mode ?? "tabs";
}

export function getActiveTabId(pathname: string): NavTabId | null {
    if (pathname === ROUTES.files) return "files";
    if (pathname === ROUTES.calendar) return "calendar";
    if (pathname === ROUTES.settings) return "settings";
    return null;
}

function routeId(pathname: string, prefix: string): string | null {
    if (!pathname.startsWith(prefix)) return null;
    const raw = pathname.slice(prefix.length);
    if (!raw || raw.includes("/")) return null;
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw;
    }
}

export function getNoteRouteId(pathname: string): string | null {
    return routeId(pathname, "/note/");
}

export function getFolderRouteId(pathname: string): string | null {
    return routeId(pathname, "/folder/");
}

export type TabBarState = {
    kind: "tab";
    mode: "tabs";
    tabId: NavTabId;
    showAdd: boolean;
    actionSlot: NavActionSlot | null;
    actions: readonly NavActionId[];
};

export type NoteBarResolvedState = {
    kind: "note-view" | "note-edit" | "new-note";
    mode: "note";
    noteId: string;
    noteMode: NoteMode;
    isNew: boolean;
    saveState: SaveState;
    savedAt: string | null;
    actions: readonly NavActionId[];
};

export type FolderBarState = {
    kind: "folder";
    mode: "folder";
    folderId: string;
    actions: readonly NavActionId[];
};

export type StaticNotesBarState = {
    kind: "static-notes";
    mode: "static-notes";
    actions: readonly NavActionId[];
};

export type ResolvedBarState =
    | TabBarState
    | NoteBarResolvedState
    | FolderBarState
    | StaticNotesBarState;

/**
 * Pure state-machine resolver for the floating bar. Note routes return `null`
 * until the note screen publishes validated state for the matching note ID so
 * mutating actions are never offered for an unvalidated record.
 */
export function resolveBarState(
    pathname: string,
    noteBarState: NoteBarState | null | undefined,
): ResolvedBarState | null {
    const navMode = getNavMode(pathname);

    if (navMode === "note") {
        const noteId = getNoteRouteId(pathname);
        if (!noteId || !noteBarState || noteBarState.noteId !== noteId) return null;

        const shared = {
            mode: "note" as const,
            noteId,
            noteMode: noteBarState.mode,
            isNew: noteBarState.isNew,
            saveState: noteBarState.saveState,
            savedAt: noteBarState.savedAt,
        };

        if (noteBarState.mode === "view") {
            return {
                ...shared,
                kind: "note-view",
                actions: NOTE_ACTIONS.view,
            };
        }

        // Latch on `savedAt` (set by every successful save) so the revealed
        // edit actions do not disappear again on the next auto-save cycle
        // (`saving`/`error` after a save). `saveState === "saved"` covers a
        // publisher that has not stamped `savedAt` yet. No extra state needed.
        const hasSaved = noteBarState.savedAt != null || noteBarState.saveState === "saved";
        const unsavedNew = noteBarState.isNew && !hasSaved;
        if (unsavedNew) {
            return {
                ...shared,
                kind: "new-note",
                actions: NEW_NOTE_ACTIONS,
            };
        }

        return {
            ...shared,
            kind: "note-edit",
            actions: NOTE_ACTIONS.edit,
        };
    }

    if (navMode === "folder") {
        const folderId = getFolderRouteId(pathname);
        if (!folderId) return null;
        return {
            kind: "folder",
            mode: "folder",
            folderId,
            actions: FOLDER_ACTIONS,
        };
    }

    if (navMode === "static-notes") {
        return {
            kind: "static-notes",
            mode: "static-notes",
            actions: STATIC_NOTE_ACTIONS,
        };
    }

    // Unknown/unmatched routes (including `/note` or `/folder` without an ID
    // and nested paths the patterns reject) render no bar, rather than
    // incorrectly highlighting the Files tab. `getNavMode` keeps its
    // historical "tabs" fallback for other callers/tests.
    const tabId = getActiveTabId(pathname);
    if (!tabId) return null;
    const actionSlot =
        tabId === "files"
            ? NAV_ACTION_SLOTS.files
            : tabId === "calendar"
              ? NAV_ACTION_SLOTS.calendar
              : null;

    return {
        kind: "tab",
        mode: "tabs",
        tabId,
        showAdd: tabId !== "settings",
        actionSlot,
        actions: [],
    };
}

export function formatSaveStatus(saveState: SaveState, savedAt: string | null): string | null {
    switch (saveState) {
        case "saving":
            return "Saving…";
        case "saved": {
            if (!savedAt) return "Saved";
            const date = new Date(savedAt);
            if (Number.isNaN(date.getTime())) return "Saved";
            const hours = String(date.getHours()).padStart(2, "0");
            const minutes = String(date.getMinutes()).padStart(2, "0");
            return `Saved ${hours}:${minutes}`;
        }
        case "error":
            return "Save failed — retry";
        case "idle":
        default:
            return null;
    }
}

/** Back uses native history when available; deep links fall back to Files. */
export function goBackOrHome(
    navigation: Pick<ImperativeRouter, "canGoBack" | "back" | "replace">,
    fallback: "/" = ROUTES.files,
): void {
    if (navigation.canGoBack()) {
        navigation.back();
    } else {
        navigation.replace(fallback);
    }
}

export const NAV_BAR_HEIGHT = 64;
export const NAV_BAR_COMPACT_HEIGHT = 56;
export const NAV_BAR_MARGIN = 12;
export const NAV_BAR_CONTENT_EXTRA = 24;

/** Stable IDs shared by RNTL, Maestro, and the bar. */
export const NAV_TEST_IDS = {
    bar: "bottom-nav",
    tab: (id: NavTabId) => `nav-tab-${id}`,
    add: "nav-add",
    action: (id: NavActionId) => `nav-action-${id}`,
    more: "nav-action-more",
    menu: "nav-menu",
    actionSlot: (tab: keyof typeof NAV_ACTION_SLOTS) => `nav-action-slot-${tab}`,
    saveStatus: "nav-save-status",
    screens: {
        files: "files-screen",
        calendar: "calendar-screen",
        settings: "settings-screen",
        note: "note-screen",
        folder: "folder-screen",
        staticNotes: "static-notes-screen",
    },
} as const;
