import { render, screen, userEvent } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import {
    useKeyboardState,
    useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import {
    SlideInLeft,
    SlideInRight,
    SlideOutLeft,
    SlideOutRight,
} from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BottomNav } from "@/components/BottomNav";
import {
    NavStateProvider,
    usePublishNoteBarState,
    useRegisterScreenActions,
} from "@/components/nav/NavStateContext";
import {
    FOLDER_ACTIONS,
    NAV_ADD,
    NAV_BAR_BUTTON_SIZE,
    NAV_BAR_COMPACT_BUTTON_SIZE,
    NAV_BAR_COMPACT_PADDING,
    NAV_BAR_KEYBOARD_BOTTOM_MARGIN,
    NAV_BAR_PADDING,
    NAV_TEST_IDS,
    NOTE_ACTIONS,
    getBarBottomMargin,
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

function setKeyboardProgress(progress: number) {
    jest.mocked(useReanimatedKeyboardAnimation).mockReturnValue({
        height: { value: progress * 300 },
        progress: { value: progress },
    } as never);
}

function setKeyboardVisible(isVisible: boolean) {
    jest.mocked(useKeyboardState).mockImplementation((selector) =>
        selector ? selector(keyboardState(isVisible)) : (undefined as never),
    );
    setKeyboardProgress(isVisible ? 1 : 0);
}

type HarnessProps = {
    pathname: string;
    noteBarState?: NoteBarState | null;
    actions?: Partial<Record<NavActionId | "retry", () => void>>;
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
        : mockPathname.startsWith("/folder/")
          ? `folder:${mockPathname.slice("/folder/".length)}`
          : `route:${mockPathname}`;
    useRegisterScreenActions(key, (actions ?? {}) as Record<string, () => void>);
    return null;
}

function navTree(props: HarnessProps) {
    return (
        <SafeAreaProvider initialMetrics={safeAreaMetrics}>
            <NavStateProvider>
                <ScreenStatePublisher {...props} />
                <BottomNav />
            </NavStateProvider>
        </SafeAreaProvider>
    );
}

async function renderNav(props: HarnessProps, { expectBar = true }: { expectBar?: boolean } = {}) {
    mockPathname = props.pathname;
    const result = await render(navTree(props));
    if (expectBar) {
        await screen.findByTestId(NAV_TEST_IDS.bar);
    }
    return result;
}

function expectFourSlots() {
    expect(screen.getByTestId(NAV_TEST_IDS.row).children).toHaveLength(4);
}

function expectButtonSize(testID: string, size = NAV_BAR_BUTTON_SIZE) {
    const node = screen.getByTestId(testID);
    expect(StyleSheet.flatten(node.parent?.props.style)).toMatchObject({
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
    });
    expect(StyleSheet.flatten(node.props.style)).toMatchObject({
        width: "100%",
        height: "100%",
    });
}

function expectFilledAction(testID: string, size = NAV_BAR_BUTTON_SIZE) {
    expectButtonSize(testID, size);
    const node = screen.getByTestId(testID);
    expect(StyleSheet.flatten(node.props.style)).toMatchObject({
        borderRadius: 999,
    });
    expect(StyleSheet.flatten(node.props.style).backgroundColor).toEqual(
        expect.any(String),
    );
}

describe("BottomNav", () => {
    beforeEach(() => {
        mockPathname = "/";
        mockRouter.replace.mockClear();
        mockRouter.push.mockClear();
        mockRouter.back.mockClear();
        mockRouter.canGoBack.mockReturnValue(true);
        setKeyboardVisible(false);
    });

    it("renders four even circular slots on Files with a faint selected tab and filled +", async () => {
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
        expect(screen.getByTestId(NAV_TEST_IDS.add)).toHaveAccessibleName(NAV_ADD.label);
        expect(screen.queryByText("Add")).toBeNull();
        // Bar buttons are icon-only; labels live in accessibility only.
        for (const label of ["Files", "Calendar", "Settings"]) {
            expect(screen.queryByText(label)).toBeNull();
        }
        expect(screen.queryByTestId("nav-add-menu")).toBeNull();
        expectFourSlots();

        // The bar is fully rounded with matching padding on every side
        // (padding top/right/bottom/left reduce to the same uniform value).
        const barStyle = StyleSheet.flatten(screen.getByTestId(NAV_TEST_IDS.bar).props.style);
        expect(barStyle).toMatchObject({
            borderRadius: 999,
            paddingHorizontal: NAV_BAR_PADDING,
            paddingVertical: NAV_BAR_PADDING,
            marginBottom: getBarBottomMargin(safeAreaMetrics.insets.bottom),
        });
        expect(barStyle.paddingVertical).toBe(barStyle.paddingHorizontal);
        expect(barStyle.marginBottom).toBeGreaterThan(safeAreaMetrics.insets.bottom);
        // Scene slides are clipped to the capsule so buttons never leak outside.
        expect(
            StyleSheet.flatten(screen.getByTestId(NAV_TEST_IDS.row).parent?.props.style),
        ).toMatchObject({ overflow: "hidden" });

        // Every button has the same circular size and is centered in an equal
        // slot; the selected tab alone gets a faint filled circle.
        for (const testID of [
            NAV_TEST_IDS.tab("files"),
            NAV_TEST_IDS.tab("calendar"),
            NAV_TEST_IDS.tab("settings"),
            NAV_TEST_IDS.add,
        ]) {
            expectButtonSize(testID);
        }
        expect(
            StyleSheet.flatten(screen.getByTestId(NAV_TEST_IDS.tab("files")).props.style)
                .backgroundColor,
        ).toEqual(expect.any(String));
        expect(
            StyleSheet.flatten(screen.getByTestId(NAV_TEST_IDS.tab("calendar")).props.style)
                .backgroundColor,
        ).toBeUndefined();
        expect(
            StyleSheet.flatten(screen.getByTestId(NAV_TEST_IDS.tab("settings")).props.style)
                .backgroundColor,
        ).toBeUndefined();
        const circle = screen.getByTestId(NAV_TEST_IDS.addCircle);
        expect(circle).toHaveStyle({
            width: "100%",
            height: "100%",
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
        });
        expect(StyleSheet.flatten(circle.props.style).backgroundColor).toEqual(
            expect.any(String),
        );

        // Tapping the active tab is a no-op (no redundant replace).
        await user.press(screen.getByTestId(NAV_TEST_IDS.tab("files")));
        expect(mockRouter.replace).not.toHaveBeenCalled();

        // + creates a new note immediately with a generated UUID + new=1.
        await user.press(screen.getByTestId(NAV_TEST_IDS.add));
        const pushedRoutes = mockRouter.push.mock.calls.map((call) => call[0] as string);
        expect(pushedRoutes).toContainEqual(expect.stringMatching(/^\/note\/.+\?new=1$/));
        const newNoteRoute = pushedRoutes.find((route) => route.startsWith("/note/")) as string;
        expect(newNoteRoute).toMatch(
            /^\/note\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\?new=1$/i,
        );
        expect(mockRouter.replace).not.toHaveBeenCalled();

        await user.press(screen.getByTestId(NAV_TEST_IDS.tab("calendar")));
        expect(mockRouter.replace).toHaveBeenCalledWith("/calendar");
    });

    it.each(["/calendar", "/settings"] as const)(
        "keeps the same four slots on %s and lets + create a note there",
        async (pathname) => {
            const user = userEvent.setup();
            await renderNav({ pathname });
            expectFourSlots();
            for (const tabId of ["files", "calendar", "settings"] as const) {
                expect(screen.getByTestId(NAV_TEST_IDS.tab(tabId))).toBeOnTheScreen();
            }
            expect(screen.getByTestId(NAV_TEST_IDS.add)).toHaveAccessibleName(NAV_ADD.label);
            expect(screen.queryByText("Today")).toBeNull();

            await user.press(screen.getByTestId(NAV_TEST_IDS.add));
            const pushedRoute = mockRouter.push.mock.calls[0]?.[0] as string | undefined;
            expect(pushedRoute).toMatch(
                /^\/note\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\?new=1$/i,
            );
        },
    );

    it("shows four slots in note view and moves star/delete into the overflow menu", async () => {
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
        // Bar action buttons are filled circular buttons, including back.
        for (const action of ["back", "edit", "reminder"] as const) {
            expectFilledAction(NAV_TEST_IDS.action(action));
        }
        expectFilledAction(NAV_TEST_IDS.more);
        expect(screen.queryByTestId(NAV_TEST_IDS.action("done"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("star"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("delete"))).toBeNull();
        expectFourSlots();

        await user.press(screen.getByTestId(NAV_TEST_IDS.action("edit")));
        expect(actions.edit).toHaveBeenCalledTimes(1);

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.more)).toHaveAccessibleName("More options");
        expect(screen.getByTestId(NAV_TEST_IDS.action("star"))).toHaveAccessibleName("Star");
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete"))).toHaveAccessibleName(
            "Delete note",
        );
        expectFourSlots();
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("star")));
        expect(actions.star).toHaveBeenCalledTimes(1);

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("delete")));
        expect(actions.delete).toHaveBeenCalledTimes(1);
    });

    it("shows back, done, save status and overflow in edit mode for an existing note", async () => {
        const user = userEvent.setup();
        const actions = { done: jest.fn(), reminder: jest.fn(), star: jest.fn() };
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
        expect(screen.queryByTestId(NAV_TEST_IDS.action("reminder"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("star"))).toBeNull();
        expectFourSlots();

        await user.press(screen.getByTestId(NAV_TEST_IDS.action("done")));
        expect(actions.done).toHaveBeenCalledTimes(1);

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.action("reminder"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("star"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete"))).toBeOnTheScreen();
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

    it("keeps four slots on an unsaved new note with only back and save status", async () => {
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
        expectFourSlots();

        await userEvent.setup().press(screen.getByTestId(NAV_TEST_IDS.action("back")));
        expect(mockRouter.back).toHaveBeenCalledTimes(1);
    });

    it("reveals the edit actions after the first successful save of a new note", async () => {
        const user = userEvent.setup();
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
        expect(screen.getByTestId(NAV_TEST_IDS.saveStatus)).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.more)).toBeOnTheScreen();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("reminder"))).toBeNull();
        expectFourSlots();

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.action("reminder"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("star"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete"))).toBeOnTheScreen();
    });

    it("pins the folder bar to four slots and moves rename/delete into the overflow menu", async () => {
        const user = userEvent.setup();
        const folderActions = {
            "new-note": jest.fn(),
            "new-folder": jest.fn(),
            "rename-folder": jest.fn(),
            "delete-folder": jest.fn(),
        };
        await renderNav({ pathname: "/folder/folder-1", actions: folderActions });

        for (const action of ["new-note", "new-folder", "back"] as const) {
            expect(screen.getByTestId(NAV_TEST_IDS.action(action))).toBeOnTheScreen();
        }
        expect(
            screen.getByTestId(NAV_TEST_IDS.action("new-note")),
        ).toHaveAccessibleName("New note in folder");
        expect(screen.getByTestId(NAV_TEST_IDS.action("new-folder"))).toHaveAccessibleName(
            "New folder",
        );
        expect(screen.getByTestId(NAV_TEST_IDS.action("back"))).toHaveAccessibleName("Back");
        expect(screen.queryByTestId(NAV_TEST_IDS.action("rename-folder"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("delete-folder"))).toBeNull();
        expect(FOLDER_ACTIONS).toContain("rename-folder");
        expectFourSlots();

        // Visible folder actions dispatch to the registered screen handlers.
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("new-note")));
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("new-folder")));
        expect(folderActions["new-note"]).toHaveBeenCalledTimes(1);
        expect(folderActions["new-folder"]).toHaveBeenCalledTimes(1);

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.action("rename-folder"))).toHaveAccessibleName(
            "Rename folder",
        );
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete-folder"))).toHaveAccessibleName(
            "Delete folder",
        );
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("rename-folder")));
        expect(folderActions["rename-folder"]).toHaveBeenCalledTimes(1);

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        await user.press(screen.getByTestId(NAV_TEST_IDS.action("delete-folder")));
        expect(folderActions["delete-folder"]).toHaveBeenCalledTimes(1);
    });

    it("uses replace('/') for back when there is no history", async () => {
        const user = userEvent.setup();
        mockRouter.canGoBack.mockReturnValue(false);
        await renderNav({ pathname: "/folder/folder-1" });

        await user.press(screen.getByTestId(NAV_TEST_IDS.action("back")));
        expect(mockRouter.replace).toHaveBeenCalledWith("/");
        expect(mockRouter.back).not.toHaveBeenCalled();
    });

    it("keeps the same bar view, halves it, and minimizes the bottom offset when the keyboard is visible", async () => {
        const result = await renderNav({ pathname: "/" });
        const closedBar = screen.getByTestId(NAV_TEST_IDS.bar);
        const closedStyle = StyleSheet.flatten(closedBar.props.style);
        expect(closedStyle.marginBottom).toBe(
            getBarBottomMargin(safeAreaMetrics.insets.bottom),
        );
        expect(closedStyle.paddingVertical).toBe(NAV_BAR_PADDING);

        setKeyboardVisible(true);
        await result.rerender(navTree({ pathname: "/" }));

        // Same bar, tabs, and + stay visible in the same positions.
        expect(screen.getByTestId(NAV_TEST_IDS.bar)).toBe(closedBar);
        for (const tabId of ["files", "calendar", "settings"] as const) {
            expect(screen.getByTestId(NAV_TEST_IDS.tab(tabId))).toBeOnTheScreen();
        }
        expect(screen.getByTestId(NAV_TEST_IDS.add)).toBeOnTheScreen();
        expectFourSlots();
        const openStyle = StyleSheet.flatten(
            screen.getByTestId(NAV_TEST_IDS.bar).props.style,
        );
        expect(openStyle).toMatchObject({
            paddingHorizontal: NAV_BAR_COMPACT_PADDING,
            paddingVertical: NAV_BAR_COMPACT_PADDING,
            marginBottom: NAV_BAR_KEYBOARD_BOTTOM_MARGIN,
        });
        expect(openStyle.paddingVertical).toBe(closedStyle.paddingVertical / 2);
        expect(openStyle.marginBottom).toBeLessThan(closedStyle.marginBottom);
        for (const testID of [
            NAV_TEST_IDS.tab("files"),
            NAV_TEST_IDS.tab("calendar"),
            NAV_TEST_IDS.tab("settings"),
            NAV_TEST_IDS.add,
        ]) {
            expectButtonSize(testID, NAV_BAR_COMPACT_BUTTON_SIZE);
        }
        expect(NAV_BAR_COMPACT_BUTTON_SIZE).toBe(NAV_BAR_BUTTON_SIZE / 2);
    });

    it("tracks keyboard progress immediately when the keyboard begins closing", async () => {
        const result = await renderNav({ pathname: "/" });
        setKeyboardVisible(true);
        await result.rerender(navTree({ pathname: "/" }));
        expect(
            StyleSheet.flatten(screen.getByTestId(NAV_TEST_IDS.bar).props.style)
                .paddingVertical,
        ).toBe(NAV_BAR_COMPACT_PADDING);

        // The keyboard is partway closed (progress 0.5), even before
        // `isVisible` flips to false: the bar is already halfway back.
        jest.mocked(useKeyboardState).mockImplementation((selector) =>
            selector ? selector(keyboardState(false)) : (undefined as never),
        );
        setKeyboardProgress(0.5);
        await result.rerender(navTree({ pathname: "/" }));

        const style = StyleSheet.flatten(
            screen.getByTestId(NAV_TEST_IDS.bar).props.style,
        );
        expect(style.paddingVertical).toBeCloseTo(
            (NAV_BAR_PADDING + NAV_BAR_COMPACT_PADDING) / 2,
        );
        expect(style.marginBottom).toBeCloseTo(
            (getBarBottomMargin(safeAreaMetrics.insets.bottom) +
                NAV_BAR_KEYBOARD_BOTTOM_MARGIN) /
                2,
        );
        expectButtonSize(
            NAV_TEST_IDS.tab("files"),
            (NAV_BAR_BUTTON_SIZE + NAV_BAR_COMPACT_BUTTON_SIZE) / 2,
        );
    });

    it("does not remount/flash the bar across tab switches", async () => {
        const result = await renderNav({ pathname: "/" });
        const filesTab = screen.getByTestId(NAV_TEST_IDS.tab("files"));
        const row = screen.getByTestId(NAV_TEST_IDS.row);

        mockPathname = "/calendar";
        await result.rerender(navTree({ pathname: "/calendar" }));

        // Same scene row and tab instances: no remount, so no fade/flash.
        expect(screen.getByTestId(NAV_TEST_IDS.tab("files"))).toBe(filesTab);
        expect(screen.getByTestId(NAV_TEST_IDS.row)).toBe(row);
        expect(screen.getByTestId(NAV_TEST_IDS.row).props.entering).toBe(SlideInLeft);
        expect(
            (row.props.entering as { lastDuration?: number }).lastDuration,
        ).toBe(140);
        expect(
            (row.props.exiting as { lastDuration?: number }).lastDuration,
        ).toBe(140);
    });

    it("slides forward from the right into a new note and reverses back to tabs", async () => {
        const result = await renderNav({ pathname: "/" });
        const slideRow = screen.getByTestId(NAV_TEST_IDS.row);
        expect(slideRow.props.entering).toBe(SlideInLeft);
        expect(slideRow.props.exiting).toBe(SlideOutLeft);
        expect(
            (slideRow.props.entering as { lastDuration?: number }).lastDuration,
        ).toBe(140);
        expect(
            (slideRow.props.exiting as { lastDuration?: number }).lastDuration,
        ).toBe(140);

        mockPathname = "/note/new-1";
        await result.rerender(
            navTree({
                pathname: "/note/new-1",
                noteBarState: {
                    noteId: "new-1",
                    mode: "edit",
                    isNew: true,
                    saveState: "idle",
                    savedAt: null,
                },
            }),
        );

        // Forward: the old tab bar content exits left, and the note bar
        // (starting with the filled back button) enters from the right.
        let row = screen.getByTestId(NAV_TEST_IDS.row);
        expect(row.props.entering).toBe(SlideInRight);
        expect(row.props.exiting).toBe(SlideOutRight);
        expectFilledAction(NAV_TEST_IDS.action("back"));

        mockPathname = "/";
        await result.rerender(navTree({ pathname: "/" }));

        // Back: opposite motion — note content exits right, tabs enter left.
        row = screen.getByTestId(NAV_TEST_IDS.row);
        expect(row.props.entering).toBe(SlideInLeft);
        expect(row.props.exiting).toBe(SlideOutLeft);
    });

    it("keeps the four-slot edit bar, half height, and minimal offset when the keyboard is open", async () => {
        const user = userEvent.setup();
        setKeyboardVisible(true);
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
        expectFourSlots();
        expect(
            StyleSheet.flatten(screen.getByTestId(NAV_TEST_IDS.bar).props.style),
        ).toMatchObject({
            paddingVertical: NAV_BAR_COMPACT_PADDING,
            marginBottom: NAV_BAR_KEYBOARD_BOTTOM_MARGIN,
        });
        expectFilledAction(NAV_TEST_IDS.action("back"), NAV_BAR_COMPACT_BUTTON_SIZE);
        expectFilledAction(NAV_TEST_IDS.action("done"), NAV_BAR_COMPACT_BUTTON_SIZE);
        expectFilledAction(NAV_TEST_IDS.more, NAV_BAR_COMPACT_BUTTON_SIZE);

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.action("reminder"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("star"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete"))).toBeOnTheScreen();
    });

    it("keeps four slots on an unsaved new note with the keyboard open", async () => {
        setKeyboardVisible(true);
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
        expectFourSlots();
    });

    it("closes the overflow menu when the route changes", async () => {
        const user = userEvent.setup();
        const result = await renderNav({ pathname: "/folder/folder-1" });

        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        expect(screen.getByTestId(NAV_TEST_IDS.action("delete-folder"))).toBeOnTheScreen();

        mockPathname = "/settings";
        await result.rerender(navTree({ pathname: "/settings" }));

        expect(screen.getByTestId(NAV_TEST_IDS.bar)).toBeOnTheScreen();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("delete-folder"))).toBeNull();
        expect(screen.getByTestId(NAV_TEST_IDS.add)).toBeOnTheScreen();
    });

    it("warns in development when a screen registers no handler for an action", async () => {
        const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
        try {
            const user = userEvent.setup();
            await renderNav({ pathname: "/folder/folder-1" });

            await user.press(screen.getByTestId(NAV_TEST_IDS.action("new-note")));
            expect(warn).toHaveBeenCalledWith(expect.stringContaining("new-note"));
        } finally {
            warn.mockRestore();
        }
    });

    it("gives every visible action a stable testID and accessibility label", async () => {
        const user = userEvent.setup();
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

        for (const action of ["back", "edit", "reminder"] as const) {
            const node = screen.getByTestId(NAV_TEST_IDS.action(action));
            expect(node.props.accessibilityLabel).toEqual(expect.any(String));
        }
        expect(NOTE_ACTIONS.view).toContain("star");
        await user.press(screen.getByTestId(NAV_TEST_IDS.more));
        for (const action of ["star", "delete"] as const) {
            const node = screen.getByTestId(NAV_TEST_IDS.action(action));
            expect(node.props.accessibilityLabel).toEqual(expect.any(String));
        }
    });
});
