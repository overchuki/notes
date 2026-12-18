import {
    FOLDER_ACTIONS,
    NAV_ADD,
    NAV_BAR_BOTTOM_OFFSET,
    NAV_BAR_BUTTON_SIZE,
    NAV_BAR_COMPACT_BUTTON_SIZE,
    NAV_BAR_COMPACT_HEIGHT,
    NAV_BAR_COMPACT_ICON_SIZE,
    NAV_BAR_COMPACT_PADDING,
    NAV_BAR_HEIGHT,
    NAV_BAR_HORIZONTAL_MARGIN,
    NAV_BAR_ICON_SIZE,
    NAV_BAR_KEYBOARD_BOTTOM_MARGIN,
    NAV_BAR_MIN_BOTTOM_MARGIN,
    NAV_BAR_PADDING,
    NAV_BAR_SLOT_COUNT,
    NAV_TAB_SLOT_COUNT,
    NAV_TABS,
    NEW_NOTE_ACTIONS,
    NOTE_ACTIONS,
    ROUTES,
    getActiveTabId,
    getBarBottomMargin,
    getNavMode,
} from "@/constants/nav";

describe("route builders", () => {
    it("builds and encodes note and folder routes", () => {
        expect(ROUTES.note("note-1")).toBe("/note/note-1");
        expect(ROUTES.folder("folder-1")).toBe("/folder/folder-1");
        expect(ROUTES.note("a b/c")).toBe("/note/a%20b%2Fc");
        expect(ROUTES.folder("a b/c")).toBe("/folder/a%20b%2Fc");
    });

    it("builds a new-note route with and without a folder", () => {
        expect(ROUTES.newNote("note-1")).toBe("/note/note-1?new=1");
        expect(ROUTES.newNote("note-1", "folder 1")).toBe(
            "/note/note-1?new=1&folderId=folder%201",
        );
        expect(ROUTES.newNote("note-1", null)).toBe("/note/note-1?new=1");
    });
});

describe("getNavMode", () => {
    it.each([
        ["/", "tabs"],
        ["/calendar", "tabs"],
        ["/settings", "tabs"],
        ["/note/note-1", "note"],
        ["/folder/folder-1", "folder"],
        ["/unknown", "tabs"],
    ] as const)("maps %s to %s", (pathname, expected) => {
        expect(getNavMode(pathname)).toBe(expected);
    });
});

describe("getActiveTabId", () => {
    it("returns the tab for a tab route", () => {
        expect(getActiveTabId("/")).toBe("files");
        expect(getActiveTabId("/calendar")).toBe("calendar");
        expect(getActiveTabId("/settings")).toBe("settings");
    });

    it("returns null outside the tab routes", () => {
        expect(getActiveTabId("/note/note-1")).toBeNull();
        expect(getActiveTabId("/folder/folder-1")).toBeNull();
        expect(getActiveTabId("/static-notes")).toBeNull();
    });
});

describe("tab and action configuration", () => {
    it("defines the three tabs in order", () => {
        expect(NAV_TABS.map(({ id, route }) => ({ id, route }))).toEqual([
            { id: "files", route: "/" },
            { id: "calendar", route: "/calendar" },
            { id: "settings", route: "/settings" },
        ]);
    });

    it("pins the bar to four equal slots", () => {
        expect(NAV_BAR_SLOT_COUNT).toBe(4);
        expect(NAV_TAB_SLOT_COUNT).toBe(NAV_BAR_SLOT_COUNT);
        expect(NAV_TAB_SLOT_COUNT).toBe(NAV_TABS.length + 1);
    });

    it("uses one button size so nav and note bars are equally tall", () => {
        expect(NAV_BAR_BUTTON_SIZE).toBe(52);
        expect(NAV_BAR_PADDING).toBe(6);
        expect(NAV_BAR_HEIGHT).toBe(NAV_BAR_BUTTON_SIZE + NAV_BAR_PADDING * 2);
        expect(NAV_BAR_HEIGHT).toBe(64);
        // Narrower than the previous 28pt side margins.
        expect(NAV_BAR_HORIZONTAL_MARGIN).toBeGreaterThan(28);
    });

    it("halves the bar, buttons, icons, and padding when the keyboard is open", () => {
        expect(NAV_BAR_COMPACT_HEIGHT).toBe(NAV_BAR_HEIGHT / 2);
        expect(NAV_BAR_COMPACT_HEIGHT).toBe(32);
        expect(NAV_BAR_COMPACT_BUTTON_SIZE).toBe(NAV_BAR_BUTTON_SIZE / 2);
        expect(NAV_BAR_COMPACT_ICON_SIZE).toBe(NAV_BAR_ICON_SIZE / 2);
        expect(NAV_BAR_COMPACT_PADDING).toBe(NAV_BAR_PADDING / 2);
        expect(NAV_BAR_COMPACT_HEIGHT).toBe(
            NAV_BAR_COMPACT_BUTTON_SIZE + NAV_BAR_COMPACT_PADDING * 2,
        );
        expect(NAV_BAR_KEYBOARD_BOTTOM_MARGIN).toBeLessThan(
            NAV_BAR_MIN_BOTTOM_MARGIN,
        );
    });

    it("offsets the bar farther from the bottom edge without double-counting", () => {
        expect(NAV_BAR_BOTTOM_OFFSET).toBeGreaterThan(0);
        expect(getBarBottomMargin(34)).toBe(34 + NAV_BAR_BOTTOM_OFFSET);
        expect(getBarBottomMargin(0)).toBe(
            NAV_BAR_MIN_BOTTOM_MARGIN + NAV_BAR_BOTTOM_OFFSET,
        );
    });

    it("defines the + button as an immediate new-note action", () => {
        expect(NAV_ADD).toEqual({
            label: "New note",
            icon: "plus",
        });
    });

    it("exposes edit in view mode and done in edit mode", () => {
        expect(NOTE_ACTIONS.view).toContain("edit");
        expect(NOTE_ACTIONS.view).not.toContain("done");
        expect(NOTE_ACTIONS.edit).toContain("done");
        expect(NOTE_ACTIONS.edit).not.toContain("edit");
        expect(NOTE_ACTIONS.view).toContain("back");
        expect(NOTE_ACTIONS.edit).toContain("back");
    });

    it("keeps an unsaved new note limited to back", () => {
        expect(NEW_NOTE_ACTIONS).toEqual(["back"]);
    });

    it("defines the folder actions", () => {
        expect(FOLDER_ACTIONS).toEqual([
            "back",
            "new-note",
            "new-folder",
            "rename-folder",
            "delete-folder",
        ]);
    });
});
