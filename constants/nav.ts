/**
 * Navigation configuration shared by the route files and the floating bottom bar.
 * Task 00 owns these decisions; task 01 implements the bar.
 */

import type { ImperativeRouter } from "expo-router";

export const ROUTES = {
    files: "/",
    calendar: "/calendar",
    settings: "/settings",
    note: (id: string) => `/note/${encodeURIComponent(id)}`,
    // Generate `id` with a UUID (task 04/05 use expo-crypto randomUUID) before calling.
    newNote: (id: string, folderId?: string | null) =>
        `/note/${encodeURIComponent(id)}?new=1${folderId ? `&folderId=${encodeURIComponent(folderId)}` : ""}`,
    folder: (id: string) => `/folder/${encodeURIComponent(id)}`,
} as const;

export type NoteMode = "view" | "edit";

export type NavMode = "tabs" | "note" | "folder";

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
    | "delete-folder";

export const NAV_TABS = [
    { id: "files", label: "Files", route: ROUTES.files, icon: "house.fill", iconOutline: "house" },
    { id: "calendar", label: "Calendar", route: ROUTES.calendar, icon: "calendar", iconOutline: "calendar" },
    { id: "settings", label: "Settings", route: ROUTES.settings, icon: "gearshape.fill", iconOutline: "gearshape" },
] as const;

export type NavTabId = (typeof NAV_TABS)[number]["id"];

/**
 * The bar always reserves four equal-width slots to prevent layout shifts.
 *
 * Bar styling note: every bar button (tabs, +, and back/edit/done/reminder/
 * more/folder actions) uses the same circular, icon-only button size. Action
 * buttons are filled with the tint color; tab buttons are unfilled with a
 * faint filled circle behind the selected tab. Buttons are evenly distributed
 * with the outer two inset by the bar padding, so the left/right rounded
 * padding around their circles stays symmetric. When the keyboard is open the
 * same buttons remain, scaled to half size with a minimal bottom offset.
 */
export const NAV_BAR_SLOT_COUNT = 4;
export const NAV_TAB_SLOT_COUNT = NAV_TABS.length + 1;
/**
 * Uniform bar padding; top/right/bottom/left all match. The outer buttons are
 * inset by exactly this amount from the rounded ends, so the circle has even
 * padding around its edge.
 */
export const NAV_BAR_PADDING = 6;
/** Every bar button shares this circular size so nav/note bars are equally tall. */
export const NAV_BAR_BUTTON_SIZE = 52;
/** Icon size scales with the bar button size. */
export const NAV_BAR_ICON_SIZE = 26;
/** The bar is narrower than the screen for a floating pill look. */
export const NAV_BAR_HORIZONTAL_MARGIN = 40;

/** Keyboard-open bar scales padding, buttons, and icons to half (height 32). */
export const NAV_BAR_COMPACT_PADDING = NAV_BAR_PADDING / 2;
export const NAV_BAR_COMPACT_BUTTON_SIZE = NAV_BAR_BUTTON_SIZE / 2;
export const NAV_BAR_COMPACT_ICON_SIZE = NAV_BAR_ICON_SIZE / 2;

export const NAV_ADD = {
    label: "New note",
    icon: "plus",
} as const;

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

export const NAV_ROUTE_RULES = [
    { pattern: /^\/$/, mode: "tabs" },
    { pattern: /^\/calendar$/, mode: "tabs" },
    { pattern: /^\/settings$/, mode: "tabs" },
    { pattern: /^\/note\/[^/]+$/, mode: "note" },
    { pattern: /^\/folder\/[^/]+$/, mode: "folder" },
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

export type ResolvedBarState = TabBarState | NoteBarResolvedState | FolderBarState;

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

    // Unknown/unmatched routes (including `/note` or `/folder` without an ID
    // and nested paths the patterns reject) render no bar, rather than
    // incorrectly highlighting the Files tab. `getNavMode` keeps its
    // historical "tabs" fallback for other callers/tests.
    const tabId = getActiveTabId(pathname);
    if (!tabId) return null;

    return {
        kind: "tab",
        mode: "tabs",
        tabId,
        showAdd: true,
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

export const NAV_BAR_HEIGHT = NAV_BAR_BUTTON_SIZE + NAV_BAR_PADDING * 2;
export const NAV_BAR_COMPACT_HEIGHT =
    NAV_BAR_COMPACT_BUTTON_SIZE + NAV_BAR_COMPACT_PADDING * 2;
export const NAV_BAR_MARGIN = 12;
export const NAV_BAR_CONTENT_EXTRA = 24;
/** Minimum gap below the bar when there is no bottom safe-area inset. */
export const NAV_BAR_MIN_BOTTOM_MARGIN = 8;
/** Extra breathing room between the bar and the bottom safe area. */
export const NAV_BAR_BOTTOM_OFFSET = 8;
/** Minimal gap between the bar and the keyboard when it is open. */
export const NAV_BAR_KEYBOARD_BOTTOM_MARGIN = 4;

/** Closed-keyboard bottom offset including the safe-area inset. */
export function getBarBottomMargin(bottomInset: number): number {
    return Math.max(bottomInset, NAV_BAR_MIN_BOTTOM_MARGIN) + NAV_BAR_BOTTOM_OFFSET;
}

/** Stable IDs shared by RNTL, Maestro, and the bar. */
export const NAV_TEST_IDS = {
    bar: "bottom-nav",
    tab: (id: NavTabId) => `nav-tab-${id}`,
    add: "nav-add",
    addCircle: "nav-add-circle",
    action: (id: NavActionId) => `nav-action-${id}`,
    more: "nav-action-more",
    menu: "nav-menu",
    row: "bottom-nav-row",
    saveStatus: "nav-save-status",
    screens: {
        files: "files-screen",
        calendar: "calendar-screen",
        settings: "settings-screen",
        note: "note-screen",
        folder: "folder-screen",
    },
} as const;
