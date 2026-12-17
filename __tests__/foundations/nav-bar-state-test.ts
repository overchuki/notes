import { router } from "expo-router";

import {
    FOLDER_ACTIONS,
    NAV_TABS,
    NAV_TEST_IDS,
    NEW_NOTE_ACTIONS,
    NOTE_ACTIONS,
    ROUTES,
    STATIC_NOTE_ACTIONS,
    formatSaveStatus,
    getFolderRouteId,
    getNoteRouteId,
    goBackOrHome,
    resolveBarState,
    type NoteBarState,
} from "@/constants/nav";

const baseNote: NoteBarState = {
    noteId: "note-1",
    mode: "view",
    isNew: false,
    saveState: "idle",
    savedAt: null,
};

describe("resolveBarState", () => {
    it("returns the Files tab with add and the Files action slot", () => {
        expect(resolveBarState("/", null)).toMatchObject({
            kind: "tab",
            mode: "tabs",
            tabId: "files",
            showAdd: true,
            actionSlot: { id: "files-actions", route: ROUTES.staticNotes },
        });
    });

    it("returns the Calendar tab with add and the calendar action slot", () => {
        expect(resolveBarState("/calendar", null)).toMatchObject({
            kind: "tab",
            mode: "tabs",
            tabId: "calendar",
            showAdd: true,
            actionSlot: { id: "calendar-actions", route: null },
        });
    });

    it("returns the Settings tab with no add or action slot", () => {
        expect(resolveBarState("/settings", null)).toMatchObject({
            kind: "tab",
            mode: "tabs",
            tabId: "settings",
            showAdd: false,
            actionSlot: null,
        });
    });

    it("returns the note-view state with view actions", () => {
        expect(resolveBarState("/note/note-1", baseNote)).toMatchObject({
            kind: "note-view",
            mode: "note",
            noteId: "note-1",
            noteMode: "view",
            actions: NOTE_ACTIONS.view,
        });
    });

    it("returns the existing note-edit state with done actions", () => {
        expect(
            resolveBarState("/note/note-1", {
                ...baseNote,
                mode: "edit",
                saveState: "saving",
            }),
        ).toMatchObject({
            kind: "note-edit",
            mode: "note",
            noteId: "note-1",
            noteMode: "edit",
            isNew: false,
            saveState: "saving",
            actions: NOTE_ACTIONS.edit,
        });
    });

    it("returns the unsaved new-note state with only back", () => {
        expect(
            resolveBarState("/note/new-1", {
                ...baseNote,
                noteId: "new-1",
                mode: "edit",
                isNew: true,
                saveState: "idle",
            }),
        ).toMatchObject({
            kind: "new-note",
            mode: "note",
            noteId: "new-1",
            noteMode: "edit",
            isNew: true,
            actions: NEW_NOTE_ACTIONS,
        });
    });

    it("reveals full edit actions after the first successful save of a new note", () => {
        expect(
            resolveBarState("/note/new-1", {
                ...baseNote,
                noteId: "new-1",
                mode: "edit",
                isNew: true,
                saveState: "saved",
                savedAt: "2026-12-15T09:05:00.000Z",
            }),
        ).toMatchObject({
            kind: "note-edit",
            actions: NOTE_ACTIONS.edit,
            saveState: "saved",
        });
    });

    it("keeps full edit actions after later auto-save cycles of a new note (latched on savedAt)", () => {
        // Once any save has succeeded, subsequent debounced cycles
        // (`saving`, then `error`) must not collapse back to back-only:
        // the user would lose Done while typing.
        for (const saveState of ["saving", "error", "idle"] as const) {
            expect(
                resolveBarState("/note/new-1", {
                    ...baseNote,
                    noteId: "new-1",
                    mode: "edit",
                    isNew: true,
                    saveState,
                    savedAt: "2026-12-15T09:05:00.000Z",
                }),
            ).toMatchObject({ kind: "note-edit", actions: NOTE_ACTIONS.edit, saveState });
        }
    });

    it("reveals edit actions on `saved` even before `savedAt` is stamped", () => {
        expect(
            resolveBarState("/note/new-1", {
                ...baseNote,
                noteId: "new-1",
                mode: "edit",
                isNew: true,
                saveState: "saved",
                savedAt: null,
            }),
        ).toMatchObject({ kind: "note-edit", actions: NOTE_ACTIONS.edit });
    });

    it("returns null (no bar) for unknown and malformed routes", () => {
        for (const pathname of [
            "/unknown",
            "/_sitemap",
            "/add",
            "/note",
            "/note/",
            "/note/a/b",
            "/folder",
            "/folder/",
            "/calendar/",
        ]) {
            expect(resolveBarState(pathname, null)).toBeNull();
        }
    });

    it("does not expose note actions before the note screen publishes validated state", () => {
        expect(resolveBarState("/note/note-1", null)).toBeNull();
        expect(resolveBarState("/note/other-note", baseNote)).toBeNull();
    });

    it("returns the folder state with folder actions", () => {
        expect(resolveBarState("/folder/folder-1", null)).toMatchObject({
            kind: "folder",
            mode: "folder",
            folderId: "folder-1",
            actions: FOLDER_ACTIONS,
        });
    });

    it("returns the static-notes state with static note actions", () => {
        expect(resolveBarState("/static-notes", null)).toMatchObject({
            kind: "static-notes",
            mode: "static-notes",
            actions: STATIC_NOTE_ACTIONS,
        });
    });
});

describe("goBackOrHome", () => {
    it("calls back when history exists", () => {
        const mockRouter = {
            canGoBack: jest.fn(() => true),
            back: jest.fn(),
            replace: jest.fn(),
        };

        goBackOrHome(mockRouter as unknown as typeof router);

        expect(mockRouter.back).toHaveBeenCalledTimes(1);
        expect(mockRouter.replace).not.toHaveBeenCalled();
    });

    it("replaces with / when there is no history", () => {
        const mockRouter = {
            canGoBack: jest.fn(() => false),
            back: jest.fn(),
            replace: jest.fn(),
        };

        goBackOrHome(mockRouter as unknown as typeof router);

        expect(mockRouter.replace).toHaveBeenCalledWith("/");
        expect(mockRouter.back).not.toHaveBeenCalled();
    });
});

describe("tab navigation targets", () => {
    it("uses the three NAV_TABS routes", () => {
        expect(NAV_TABS.map((tab) => tab.route)).toEqual([
            ROUTES.files,
            ROUTES.calendar,
            ROUTES.settings,
        ]);
    });

    it("exposes stable testID helpers", () => {
        expect(NAV_TEST_IDS.bar).toBe("bottom-nav");
        expect(NAV_TEST_IDS.tab("files")).toBe("nav-tab-files");
        expect(NAV_TEST_IDS.add).toBe("nav-add");
        expect(NAV_TEST_IDS.action("edit")).toBe("nav-action-edit");
        expect(NAV_TEST_IDS.actionSlot("files")).toBe("nav-action-slot-files");
        expect(NAV_TEST_IDS.saveStatus).toBe("nav-save-status");
    });
});

describe("formatSaveStatus", () => {
    it("formats the save state for the bar", () => {
        expect(formatSaveStatus("idle", null)).toBeNull();
        expect(formatSaveStatus("saving", null)).toBe("Saving…");
        expect(formatSaveStatus("error", null)).toBe("Save failed — retry");
        expect(formatSaveStatus("saved", "2026-12-15T09:05:00")).toMatch(/^Saved \d{2}:\d{2}$/);
    });

    it("falls back to plain `Saved` without a usable timestamp", () => {
        expect(formatSaveStatus("saved", null)).toBe("Saved");
        expect(formatSaveStatus("saved", "not-a-date")).toBe("Saved");
    });
});

describe("route ID extraction", () => {
    it("decodes encoded note/folder IDs to match router params", () => {
        expect(getNoteRouteId("/note/a%20b%2Fc")).toBe("a b/c");
        expect(getFolderRouteId("/folder/a%20b%2Fc")).toBe("a b/c");
        expect(getNoteRouteId("/note/plain-1")).toBe("plain-1");
    });

    it("returns null for missing, nested, or non-matching paths", () => {
        expect(getNoteRouteId("/note/")).toBeNull();
        expect(getNoteRouteId("/note/a/b")).toBeNull();
        expect(getNoteRouteId("/notes/a")).toBeNull();
        expect(getFolderRouteId("/folder")).toBeNull();
        expect(getFolderRouteId("/note/a")).toBeNull();
    });

    it("keeps the raw segment when percent-decoding fails", () => {
        expect(getNoteRouteId("/note/%E0%A4%A")).toBe("%E0%A4%A");
    });
});
