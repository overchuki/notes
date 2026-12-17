import { render, screen, userEvent } from "@testing-library/react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BottomNav } from "@/components/BottomNav";
import {
    CALENDAR_ACTIONS_KEY,
    NavStateProvider,
    usePublishNoteBarState,
    useRegisterScreenActions,
} from "@/components/nav/NavStateContext";
import {
    FOLDER_ACTIONS,
    NAV_TEST_IDS,
    NOTE_ACTIONS,
    type NavActionId,
    type NoteBarState,
} from "@/constants/nav";

const mockRouter = {
    replace: jest.fn(),
    push: jest.fn(),
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
};

let mockPathname = "/";

jest.mock("expo-router", () => ({
    usePathname: () => mockPathname,
    useRouter: () => mockRouter,
}));

const safeAreaMetrics = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

function keyboardState(isVisible: boolean) {
    return {
        isVisible,
        height: isVisible ? 300 : 0,
        duration: 0,
        timestamp: 0,
        target: 0,
        type: "default" as const,
        appearance: "light" as const,
    };
}

type HarnessProps = {
    pathname: string;
    noteBarState?: NoteBarState | null;
    actions?: Partial<Record<NavActionId | "retry" | "today", () => void>>;
};

function ScreenStatePublisher({
    noteBarState,
    actions,
}: {
    noteBarState?: NoteBarState | null;
    actions?: HarnessProps["actions"];
}) {
    usePublishNoteBarState(noteBarState ?? null);
    const key = noteBarState
        ? `note:${noteBarState.noteId}`
        : mockPathname === "/calendar"
          ? CALENDAR_ACTIONS_KEY
          : mockPathname.startsWith("/folder/")
          ? `folder:${mockPathname.slice("/folder/".length)}`
          : mockPathname === "/static-notes"
            ? "static-notes"
            : `route:${mockPathname}`;
    // (calendar branch above must win over the generic route key so the
    // `today` dispatch in BottomNav reaches the registered handler)
    useRegisterScreenActions(key, (actions ?? {}) as Record<string, () => void>);
    return null;
}

async function renderNav(
    { pathname, noteBarState, actions }: HarnessProps,
    { expectBar = true }: { expectBar?: boolean } = {},
) {
    mockPathname = pathname;
    const result = await render(
        <SafeAreaProvider initialMetrics={safeAreaMetrics}>
            <NavStateProvider>
                <ScreenStatePublisher noteBarState={noteBarState} actions={actions} />
                <BottomNav />
            </NavStateProvider>
        </SafeAreaProvider>,
    );
    if (expectBar) {
        await screen.findByTestId(NAV_TEST_IDS.bar);
    }
    return result;
}

describe("BottomNav", () => {
    beforeEach(() => {
        mockPathname = "/";
        mockRouter.replace.mockClear();
        mockRouter.push.mockClear();
        mockRouter.back.mockClear();
        mockRouter.canGoBack.mockReturnValue(true);
        jest.mocked(useKeyboardState).mockImplementation((selector) =>
            selector ? selector(keyboardState(false)) : (undefined as never),
        );
    });

    it("renders tabs, add, and the Files action slot on the Files tab", async () => {
        const user = userEvent.setup();
        await renderNav({ pathname: "/" });

        for (const tabId of ["files", "calendar", "settings"] as const) {
            expect(screen.getByTestId(NAV_TEST_IDS.tab(tabId))).toBeOnTheScreen();
        }
        expect(screen.getByTestId(NAV_TEST_IDS.tab("files"))).toHaveAccessibleName("Files");
        expect(screen.getByTestId(NAV_TEST_IDS.tab("calendar"))).toHaveAccessibleName(
            "Calendar",
        );
        expect(screen.getByTestId(NAV_TEST_IDS.tab("settings"))).toHaveAccessibleName(
            "Settings",
        );
        expect(screen.getByTestId(NAV_TEST_IDS.add)).toHaveAccessibleName("New note");
        expect(screen.getByTestId(NAV_TEST_IDS.actionSlot("files"))).toHaveAccessibleName(
            "Static notes",
        );

        // Tapping the active tab is a no-op (no redundant replace).
        await user.press(screen.getByTestId(NAV_TEST_IDS.tab("files")));
        expect(mockRouter.replace).not.toHaveBeenCalled();

        // Add pushes a brand-new note route with a generated UUID + new=1.
        await user.press(screen.getByTestId(NAV_TEST_IDS.add));
        const pushedRoutes = mockRouter.push.mock.calls.map((call) => call[0] as string);
        expect(pushedRoutes).toContainEqual(expect.stringMatching(/^\/note\/.+\?new=1$/));
        const newNoteRoute = pushedRoutes.find((route) => route.startsWith("/note/")) as string;
        expect(newNoteRoute).toMatch(
            /^\/note\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\?new=1$/i,
        );

        await user.press(screen.getByTestId(NAV_TEST_IDS.tab("calendar")));
        expect(mockRouter.replace).toHaveBeenCalledWith("/calendar");

        await user.press(screen.getByTestId(NAV_TEST_IDS.actionSlot("files")));
        expect(mockRouter.push).toHaveBeenCalledWith("/static-notes");
    });

    it("renders the calendar action slot on the Calendar tab and dispatches today", async () => {
        const user = userEvent.setup();
        const today = jest.fn();
        await renderNav({ pathname: "/calendar", actions: { today } });

        expect(screen.getByTestId(NAV_TEST_IDS.add)).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.actionSlot("calendar"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.actionSlot("calendar"))).toHaveAccessibleName(
            "Today",
        );
        expect(screen.queryByTestId(NAV_TEST_IDS.actionSlot("files"))).toBeNull();

        await user.press(screen.getByTestId(NAV_TEST_IDS.actionSlot("calendar")));
        expect(today).toHaveBeenCalledTimes(1);
    });

    it("renders only tabs on Settings", async () => {
        await renderNav({ pathname: "/settings" });

        expect(screen.getByTestId(NAV_TEST_IDS.tab("settings"))).toBeOnTheScreen();
        expect(screen.queryByTestId(NAV_TEST_IDS.add)).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.actionSlot("files"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.actionSlot("calendar"))).toBeNull();
    });

    it("shows edit and secondary actions in note view mode", async () => {
        const user = userEvent.setup();
        const actions = {
            edit: jest.fn(),
            reminder: jest.fn(),
            star: jest.fn(),
            delete: jest.fn(),
        };
        await renderNav({
            pathname: "/note/note-1",
            noteBarState: {
                noteId: "note-1",
                mode: "view",
                isNew: false,
                saveState: "idle",
                savedAt: null,
            },
            actions,
        });

        expect(screen.getByTestId(NAV_TEST_IDS.action("edit"))).toHaveAccessibleName("Edit");
        expect(screen.getByTestId(NAV_TEST_IDS.action("back"))).toHaveAccessibleName("Back");
        expect(screen.getByTestId(NAV_TEST_IDS.action("reminder"))).toHaveAccessibleName(
            "Reminder",
        );
        expect(screen.getByTestId(NAV_TEST_IDS.action("star"))).toHaveAccessibleName("Star");
        expect(screen.queryByTestId(NAV_TEST_IDS.action("done"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("delete"))).toBeNull();

        await user.press(screen.getByTestId(NAV_TEST_IDS.action("edit")));
        expect(actions.edit).toHaveBeenCalledTimes(1);

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.more)).toHaveAccessibleName("More options");
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete"))).toHaveAccessibleName(
            "Delete note",
        );
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("delete")));
        expect(actions.delete).toHaveBeenCalledTimes(1);
    });

    it("shows done and save status in edit mode for an existing note", async () => {
        const user = userEvent.setup();
        const actions = { done: jest.fn() };
        await renderNav({
            pathname: "/note/note-1",
            noteBarState: {
                noteId: "note-1",
                mode: "edit",
                isNew: false,
                saveState: "saved",
                savedAt: "2026-12-15T09:05:00",
            },
            actions,
        });

        expect(screen.getByTestId(NAV_TEST_IDS.action("done"))).toHaveAccessibleName("Done");
        expect(screen.queryByTestId(NAV_TEST_IDS.action("edit"))).toBeNull();
        expect(screen.getByTestId(NAV_TEST_IDS.saveStatus)).toHaveTextContent(
            /^Saved \d{2}:\d{2}$/,
        );
        // A non-error save status is informational text, not a button.
        expect(screen.getByTestId(NAV_TEST_IDS.saveStatus).props.accessibilityRole).not.toBe(
            "button",
        );
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("done")));
        expect(actions.done).toHaveBeenCalledTimes(1);
        expect(NOTE_ACTIONS.edit).toContain("done");
    });

    it("makes the error save status a retry button", async () => {
        const user = userEvent.setup();
        const actions = { retry: jest.fn() };
        await renderNav({
            pathname: "/note/note-1",
            noteBarState: {
                noteId: "note-1",
                mode: "edit",
                isNew: false,
                saveState: "error",
                savedAt: null,
            },
            actions,
        });

        const status = screen.getByTestId(NAV_TEST_IDS.saveStatus);
        expect(status).toHaveAccessibleName("Save failed — retry");
        expect(status.props.accessibilityRole).toBe("button");

        await user.press(status);
        expect(actions.retry).toHaveBeenCalledTimes(1);
    });

    it("shows only back on an unsaved new note", async () => {
        await renderNav({
            pathname: "/note/new-1",
            noteBarState: {
                noteId: "new-1",
                mode: "edit",
                isNew: true,
                saveState: "idle",
                savedAt: null,
            },
        });

        expect(screen.getByTestId(NAV_TEST_IDS.action("back"))).toBeOnTheScreen();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("done"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("reminder"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("star"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.more)).toBeNull();

        await userEvent.setup().press(screen.getByTestId(NAV_TEST_IDS.action("back")));
        expect(mockRouter.back).toHaveBeenCalledTimes(1);
    });

    it("reveals edit actions after the first successful save of a new note", async () => {
        await renderNav({
            pathname: "/note/new-1",
            noteBarState: {
                noteId: "new-1",
                mode: "edit",
                isNew: true,
                saveState: "saved",
                savedAt: "2026-12-15T09:05:00",
            },
        });

        expect(screen.getByTestId(NAV_TEST_IDS.action("done"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("reminder"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("star"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.more)).toBeOnTheScreen();
    });

    it("renders all folder actions and delete-folder in the menu", async () => {
        const user = userEvent.setup();
        const folderActions = {
            "new-note": jest.fn(),
            "new-folder": jest.fn(),
            "rename-folder": jest.fn(),
            "delete-folder": jest.fn(),
        };
        await renderNav({ pathname: "/folder/folder-1", actions: folderActions });

        for (const action of FOLDER_ACTIONS.filter((id) => id !== "delete-folder")) {
            expect(screen.getByTestId(NAV_TEST_IDS.action(action))).toBeOnTheScreen();
        }
        expect(
            screen.getByTestId(NAV_TEST_IDS.action("new-note")),
        ).toHaveAccessibleName("New note in folder");
        expect(screen.getByTestId(NAV_TEST_IDS.action("new-folder"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("new-folder"))).toHaveAccessibleName(
            "New folder",
        );
        expect(screen.getByTestId(NAV_TEST_IDS.action("rename-folder"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("rename-folder"))).toHaveAccessibleName(
            "Rename folder",
        );
        expect(screen.getByTestId(NAV_TEST_IDS.action("back"))).toHaveAccessibleName("Back");

        // Primary folder actions dispatch to the registered screen handlers.
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("new-note")));
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("new-folder")));
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("rename-folder")));
        expect(folderActions["new-note"]).toHaveBeenCalledTimes(1);
        expect(folderActions["new-folder"]).toHaveBeenCalledTimes(1);
        expect(folderActions["rename-folder"]).toHaveBeenCalledTimes(1);

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete-folder"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete-folder"))).toHaveAccessibleName(
            "Delete folder",
        );
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("delete-folder")));
        expect(folderActions["delete-folder"]).toHaveBeenCalledTimes(1);
    });

    it("renders static-note actions and dispatches copy", async () => {
        const user = userEvent.setup();
        const copy = jest.fn();
        await renderNav({
            pathname: "/static-notes",
            actions: { "copy-static-note": copy },
        });

        expect(screen.getByTestId(NAV_TEST_IDS.action("back"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("copy-static-note"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("copy-static-note"))).toHaveAccessibleName(
            "Copy to my notes",
        );

        await user.press(screen.getByTestId(NAV_TEST_IDS.action("copy-static-note")));
        expect(copy).toHaveBeenCalledTimes(1);
    });

    it("uses replace('/') for back when there is no history", async () => {
        const user = userEvent.setup();
        mockRouter.canGoBack.mockReturnValue(false);
        await renderNav({ pathname: "/folder/folder-1" });

        await user.press(screen.getByTestId(NAV_TEST_IDS.action("back")));
        expect(mockRouter.replace).toHaveBeenCalledWith("/");
        expect(mockRouter.back).not.toHaveBeenCalled();
    });

    it("hides tabs, add, and slot in compact keyboard mode", async () => {
        jest.mocked(useKeyboardState).mockImplementation((selector) =>
            selector ? selector(keyboardState(true)) : (undefined as never),
        );
        await renderNav({ pathname: "/" }, { expectBar: false });

        expect(screen.queryByTestId(NAV_TEST_IDS.bar)).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.tab("files"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.add)).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.actionSlot("files"))).toBeNull();
    });

    it("keeps back, done, save status and moves secondary actions into the menu in compact edit mode", async () => {
        const user = userEvent.setup();
        jest.mocked(useKeyboardState).mockImplementation((selector) =>
            selector ? selector(keyboardState(true)) : (undefined as never),
        );
        await renderNav({
            pathname: "/note/note-1",
            noteBarState: {
                noteId: "note-1",
                mode: "edit",
                isNew: false,
                saveState: "saving",
                savedAt: null,
            },
        });

        expect(screen.getByTestId(NAV_TEST_IDS.action("back"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("done"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.saveStatus)).toHaveTextContent("Saving…");
        expect(screen.queryByTestId(NAV_TEST_IDS.action("reminder"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("star"))).toBeNull();

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.action("reminder"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("star"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete"))).toBeOnTheScreen();
    });

    it("keeps only back in compact mode on an unsaved new note", async () => {
        jest.mocked(useKeyboardState).mockImplementation((selector) =>
            selector ? selector(keyboardState(true)) : (undefined as never),
        );
        await renderNav({
            pathname: "/note/new-1",
            noteBarState: {
                noteId: "new-1",
                mode: "edit",
                isNew: true,
                saveState: "idle",
                savedAt: null,
            },
        });

        expect(screen.getByTestId(NAV_TEST_IDS.action("back"))).toBeOnTheScreen();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("done"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.more)).toBeNull();
    });

    it("closes the overflow menu when the route changes", async () => {
        const user = userEvent.setup();
        const result = await renderNav({ pathname: "/folder/folder-1" });

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete-folder"))).toBeOnTheScreen();

        mockPathname = "/settings";
        await result.rerender(
            <SafeAreaProvider initialMetrics={safeAreaMetrics}>
                <NavStateProvider>
                    <ScreenStatePublisher actions={{}} />
                    <BottomNav />
                </NavStateProvider>
            </SafeAreaProvider>,
        );

        expect(screen.getByTestId(NAV_TEST_IDS.bar)).toBeOnTheScreen();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("delete-folder"))).toBeNull();
    });

    it("warns in development when a screen registers no handler for an action", async () => {
        const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
        try {
            const user = userEvent.setup();
            await renderNav({ pathname: "/static-notes" });

            await user.press(screen.getByTestId(NAV_TEST_IDS.action("copy-static-note")));
            expect(warn).toHaveBeenCalledWith(expect.stringContaining("copy-static-note"));
        } finally {
            warn.mockRestore();
        }
    });

    it("gives every visible action a stable testID and accessibility label", async () => {
        await renderNav({
            pathname: "/note/note-1",
            noteBarState: {
                noteId: "note-1",
                mode: "view",
                isNew: false,
                saveState: "idle",
                savedAt: null,
            },
        });

        for (const action of NOTE_ACTIONS.view.filter((id) => id !== "delete")) {
            const node = screen.getByTestId(NAV_TEST_IDS.action(action));
            expect(node.props.accessibilityLabel).toEqual(expect.any(String));
        }
    });
});
