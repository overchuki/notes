import {
    act,
    cleanup,
    fireEvent,
    renderRouter,
    screen,
    waitFor,
} from "expo-router/testing-library";

import { Alert, Appearance } from "react-native";

import { NAV_TEST_IDS } from "@/constants/nav";

const UUID_NOTE_PATH = /^\/note\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type AlertButton = { text?: string; style?: string; onPress?: () => void };

async function confirmAlert(alertSpy: jest.SpyInstance) {
    const calls = alertSpy.mock.calls as unknown as Array<
        [string?, string?, AlertButton[]?]
    >;
    const buttons = calls[calls.length - 1]?.[2] ?? [];
    const confirm = buttons.find((button) => button.text === "Delete");
    await act(async () => {
        confirm?.onPress?.();
    });
}

afterEach(() => {
    cleanup();
    jest.useRealTimers();
});

async function press(testID: string) {
    await act(async () => {
        fireEvent.press(await screen.findByTestId(testID));
    });
}

describe("navigation shell routes", () => {
    it("resolves / to the Files screen only", async () => {
        const router = await renderRouter("./app", { initialUrl: "/" });

        expect(router.getPathname()).toBe("/");
        expect(await screen.findByTestId("files-screen")).toBeOnTheScreen();
        expect(screen.queryByText("Explore")).toBeNull();
        expect(screen.getByTestId(NAV_TEST_IDS.bar)).toBeOnTheScreen();
    });

    it("replaces between tabs without growing the stack", async () => {
        const router = await renderRouter("./app", { initialUrl: "/" });
        const initialRouteCount = router.getRouterState()?.routes.length;

        await press(NAV_TEST_IDS.tab("calendar"));
        await waitFor(() => expect(router.getPathname()).toBe("/calendar"));
        expect(router.getRouterState()?.routes.length).toBe(initialRouteCount);
        expect(await screen.findByTestId("calendar-screen")).toBeOnTheScreen();

        await press(NAV_TEST_IDS.tab("settings"));
        await waitFor(() => expect(router.getPathname()).toBe("/settings"));
        expect(router.getRouterState()?.routes.length).toBe(initialRouteCount);
        expect(await screen.findByTestId("settings-screen")).toBeOnTheScreen();
        expect(screen.getByTestId("settings-theme-toggle")).toBeOnTheScreen();
    });

    it("falls back safely to / when back is pressed on a deep link", async () => {
        const router = await renderRouter("./app", {
            initialUrl: "/note/deep-new?new=1",
        });

        expect(await screen.findByTestId("note-screen")).toBeOnTheScreen();
        await press(NAV_TEST_IDS.action("back"));

        await waitFor(() => expect(router.getPathname()).toBe("/"));
        expect(await screen.findByTestId("files-screen")).toBeOnTheScreen();
    });

    it("opens the Files action slot into /static-notes", async () => {
        const router = await renderRouter("./app", { initialUrl: "/" });

        await press(NAV_TEST_IDS.actionSlot("files"));
        await waitFor(() => expect(router.getPathname()).toBe("/static-notes"));
        expect(await screen.findByTestId("static-notes-screen")).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("copy-static-note"))).toBeOnTheScreen();

        // Task 10 stub is registered: pressing copy is a harmless no-op for now.
        await press(NAV_TEST_IDS.action("copy-static-note"));
        expect(router.getPathname()).toBe("/static-notes");
    });

    it("static-notes back returns to Files", async () => {
        const router = await renderRouter("./app", { initialUrl: "/" });

        await press(NAV_TEST_IDS.actionSlot("files"));
        await waitFor(() => expect(router.getPathname()).toBe("/static-notes"));

        await press(NAV_TEST_IDS.action("back"));
        await waitFor(() => expect(router.getPathname()).toBe("/"));
        expect(await screen.findByTestId("files-screen")).toBeOnTheScreen();
    });

    it("falls back safely to / when folder back is pressed on a deep link", async () => {
        const router = await renderRouter("./app", { initialUrl: "/folder/folder-1" });

        expect(await screen.findByTestId("folder-screen")).toBeOnTheScreen();
        await press(NAV_TEST_IDS.action("back"));

        await waitFor(() => expect(router.getPathname()).toBe("/"));
        expect(await screen.findByTestId("files-screen")).toBeOnTheScreen();
    });

    it("calendar action slot press is wired (task 09 stub) and stays on Calendar", async () => {
        const router = await renderRouter("./app", { initialUrl: "/calendar" });

        await press(NAV_TEST_IDS.actionSlot("calendar"));
        expect(router.getPathname()).toBe("/calendar");
        expect(await screen.findByTestId("calendar-screen")).toBeOnTheScreen();
    });

    it("add button pushes a new note (UUID, new=1) and back returns to Files", async () => {
        const router = await renderRouter("./app", { initialUrl: "/" });

        await press(NAV_TEST_IDS.add);
        await waitFor(() => expect(router.getPathname()).toMatch(UUID_NOTE_PATH));
        expect(await screen.findByTestId("note-screen")).toBeOnTheScreen();
        // New unsaved note: edit mode with only back in the bar.
        expect(screen.getByTestId(NAV_TEST_IDS.action("back"))).toBeOnTheScreen();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("done"))).toBeNull();

        await press(NAV_TEST_IDS.action("back"));
        await waitFor(() => expect(router.getPathname()).toBe("/"));
        expect(await screen.findByTestId("files-screen")).toBeOnTheScreen();
    });

    it("add from Calendar pushes (does not replace) so back returns to Calendar", async () => {
        const router = await renderRouter("./app", { initialUrl: "/calendar" });

        await press(NAV_TEST_IDS.add);
        await waitFor(() => expect(router.getPathname()).toMatch(UUID_NOTE_PATH));
        expect(await screen.findByTestId("note-screen")).toBeOnTheScreen();

        await press(NAV_TEST_IDS.action("back"));
        await waitFor(() => expect(router.getPathname()).toBe("/calendar"));
        expect(await screen.findByTestId("calendar-screen")).toBeOnTheScreen();
    });

    it("folder new-note pushes /note/<uuid>?new=1&folderId=<id> and back returns to the folder", async () => {
        const router = await renderRouter("./app", { initialUrl: "/folder/folder-1" });

        await press(NAV_TEST_IDS.action("new-note"));
        await waitFor(() => expect(router.getPathname()).toMatch(UUID_NOTE_PATH));
        expect(await screen.findByTestId("note-screen")).toBeOnTheScreen();
        expect(await screen.findByText("folder: folder-1")).toBeOnTheScreen();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("done"))).toBeNull();

        await press(NAV_TEST_IDS.action("back"));
        await waitFor(() => expect(router.getPathname()).toBe("/folder/folder-1"));
        expect(await screen.findByTestId("folder-screen")).toBeOnTheScreen();
    });

    it("settings theme toggle flips the appearance scheme", async () => {
        const setColorScheme = jest.spyOn(Appearance, "setColorScheme").mockImplementation(() => {});
        try {
            await renderRouter("./app", { initialUrl: "/settings" });
            const before = Appearance.getColorScheme();

            // Switches respond to `valueChange`, not `press`, in RNTL.
            const toggle = await screen.findByTestId("settings-theme-toggle");
            await act(async () => {
                fireEvent(toggle, "valueChange", toggle.props.value ? false : true);
            });
            expect(setColorScheme).toHaveBeenCalledTimes(1);
            expect(setColorScheme).toHaveBeenCalledWith(before === "dark" ? "light" : "dark");
        } finally {
            setColorScheme.mockRestore();
        }
    });

    it("renders the note screen in view mode and switches modes in place", async () => {
        const router = await renderRouter("./app", { initialUrl: "/note/note-1" });

        expect(await screen.findByTestId("note-screen")).toBeOnTheScreen();
        expect(await screen.findByTestId(NAV_TEST_IDS.action("edit"))).toBeOnTheScreen();

        await press(NAV_TEST_IDS.action("edit"));
        expect(await screen.findByTestId(NAV_TEST_IDS.action("done"))).toBeOnTheScreen();
        expect(router.getPathname()).toBe("/note/note-1");

        await press(NAV_TEST_IDS.action("done"));
        expect(await screen.findByTestId(NAV_TEST_IDS.action("edit"))).toBeOnTheScreen();
    });

    it("starts a new note in edit mode with only back available", async () => {
        const router = await renderRouter("./app", {
            initialUrl: "/note/new-note?new=1&folderId=folder-1",
        });

        expect(await screen.findByTestId("note-screen")).toBeOnTheScreen();
        await waitFor(() =>
            expect(screen.getByTestId(NAV_TEST_IDS.action("back"))).toBeOnTheScreen(),
        );
        expect(screen.queryByTestId(NAV_TEST_IDS.action("done"))).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("edit"))).toBeNull();
        expect(router.getPathname()).toBe("/note/new-note");
    });

    it("renders the folder stub and its route", async () => {
        const router = await renderRouter("./app", { initialUrl: "/folder/folder-1" });

        expect(await screen.findByTestId("folder-screen")).toBeOnTheScreen();
        expect(await screen.findByTestId(NAV_TEST_IDS.action("new-note"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("new-folder"))).toBeOnTheScreen();
        expect(screen.getByTestId(NAV_TEST_IDS.action("rename-folder"))).toBeOnTheScreen();
        expect(router.getPathname()).toBe("/folder/folder-1");
    });

    it("note delete is an honest stub: confirmation does not navigate away or fake deletion", async () => {
        const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
        try {
            const router = await renderRouter("./app", { initialUrl: "/note/note-1" });
            expect(await screen.findByTestId("note-screen")).toBeOnTheScreen();

            // Star/reminder stubs are registered (task 05/06/09): harmless presses.
            await press(NAV_TEST_IDS.action("star"));
            await press(NAV_TEST_IDS.action("reminder"));
            expect(router.getPathname()).toBe("/note/note-1");

            await press(NAV_TEST_IDS.more);
            await press(NAV_TEST_IDS.action("delete"));
            expect(alertSpy).toHaveBeenCalledTimes(1);
            expect(alertSpy.mock.calls[0]?.[0]).toBe("Delete note?");

            await confirmAlert(alertSpy);
            // Until task 05/06 wires real deletion, confirming must not
            // navigate away as if the note had been deleted.
            expect(router.getPathname()).toBe("/note/note-1");
            expect(await screen.findByTestId("note-screen")).toBeOnTheScreen();
        } finally {
            alertSpy.mockRestore();
        }
    });

    it("folder stub actions are wired; delete confirmation does not fake deletion", async () => {
        const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
        try {
            const router = await renderRouter("./app", { initialUrl: "/folder/folder-1" });
            expect(await screen.findByTestId("folder-screen")).toBeOnTheScreen();

            // New-folder/rename modals are task 05/07; stubs are harmless presses.
            await press(NAV_TEST_IDS.action("new-folder"));
            await press(NAV_TEST_IDS.action("rename-folder"));
            expect(router.getPathname()).toBe("/folder/folder-1");

            await press(NAV_TEST_IDS.more);
            await press(NAV_TEST_IDS.action("delete-folder"));
            expect(alertSpy).toHaveBeenCalledTimes(1);
            expect(alertSpy.mock.calls[0]?.[0]).toBe("Delete folder?");

            await confirmAlert(alertSpy);
            expect(router.getPathname()).toBe("/folder/folder-1");
            expect(await screen.findByTestId("folder-screen")).toBeOnTheScreen();
        } finally {
            alertSpy.mockRestore();
        }
    });

    it("removes the template add and (tabs) routes", async () => {
        const router = await renderRouter("./app", { initialUrl: "/add" });

        // An unknown route is unmatched: no bar, and none of the old add
        // screen's inputs either.
        expect(router.getPathname()).toBe("/add");
        expect(screen.queryByTestId(NAV_TEST_IDS.bar)).toBeNull();
        expect(screen.queryByTestId(NAV_TEST_IDS.action("back"))).toBeNull();
        expect(screen.queryByPlaceholderText("Title")).toBeNull();
        expect(screen.queryByPlaceholderText("Note")).toBeNull();
    });
});
