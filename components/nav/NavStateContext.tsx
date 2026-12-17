import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";

import type { NavActionId, NoteBarState } from "@/constants/nav";

export type BarActionHandlers = Partial<
    Record<NavActionId | "retry" | "today", () => void>
>;

type NavStateContextValue = {
    noteBarStates: Record<string, NoteBarState>;
    setNoteBarState: (noteId: string, state: NoteBarState | null) => void;
    registerScreenActions: (key: string, handlers: BarActionHandlers) => () => void;
    getScreenActions: (key: string) => BarActionHandlers;
};

const EMPTY_HANDLERS: BarActionHandlers = {};

const NavStateContext = createContext<NavStateContextValue>({
    noteBarStates: {},
    setNoteBarState: () => {},
    registerScreenActions: () => () => {},
    getScreenActions: () => EMPTY_HANDLERS,
});

export function NavStateProvider({ children }: { children: ReactNode }) {
    const [noteBarStates, setNoteBarStates] = useState<Record<string, NoteBarState>>({});
    const actionsRef = useRef<Record<string, BarActionHandlers>>({});

    const setNoteBarState = useCallback((noteId: string, state: NoteBarState | null) => {
        setNoteBarStates((previous) => {
            if (state === null) {
                if (!(noteId in previous)) return previous;
                const next = { ...previous };
                delete next[noteId];
                return next;
            }

            const existing = previous[noteId];
            if (
                existing &&
                existing.mode === state.mode &&
                existing.isNew === state.isNew &&
                existing.saveState === state.saveState &&
                existing.savedAt === state.savedAt
            ) {
                return previous;
            }

            return { ...previous, [noteId]: state };
        });
    }, []);

    const registerScreenActions = useCallback((key: string, handlers: BarActionHandlers) => {
        actionsRef.current[key] = handlers;
        return () => {
            if (actionsRef.current[key] === handlers) {
                delete actionsRef.current[key];
            }
        };
    }, []);

    const getScreenActions = useCallback((key: string) => {
        return actionsRef.current[key] ?? EMPTY_HANDLERS;
    }, []);

    const value = useMemo(
        () => ({
            noteBarStates,
            setNoteBarState,
            registerScreenActions,
            getScreenActions,
        }),
        [getScreenActions, noteBarStates, registerScreenActions, setNoteBarState],
    );

    return <NavStateContext.Provider value={value}>{children}</NavStateContext.Provider>;
}

export function useNavState(): NavStateContextValue {
    return useContext(NavStateContext);
}

/** Publish the note screen's local mode/save state so the bar can render its action set. */
export function usePublishNoteBarState(state: NoteBarState | null): void {
    const { setNoteBarState } = useNavState();
    const noteId = state?.noteId;
    const mode = state?.mode;
    const isNew = state?.isNew;
    const saveState = state?.saveState;
    const savedAt = state?.savedAt;

    useEffect(() => {
        if (!noteId) return;
        setNoteBarState(noteId, {
            noteId,
            mode: mode ?? "view",
            isNew: isNew ?? false,
            saveState: saveState ?? "idle",
            savedAt: savedAt ?? null,
        });
    }, [isNew, mode, noteId, saveState, savedAt, setNoteBarState]);

    useEffect(() => {
        if (!noteId) return;
        return () => {
            setNoteBarState(noteId, null);
        };
    }, [noteId, setNoteBarState]);
}

export function noteActionsKey(noteId: string): string {
    return `note:${noteId}`;
}

export function folderActionsKey(folderId: string): string {
    return `folder:${folderId}`;
}

export const STATIC_NOTES_ACTIONS_KEY = "static-notes";
export const CALENDAR_ACTIONS_KEY = "calendar";

/** Register bar action handlers for the currently mounted screen. */
export function useRegisterScreenActions(key: string, actions: BarActionHandlers): void {
    const { registerScreenActions } = useNavState();

    useEffect(() => {
        if (!key) return;
        return registerScreenActions(key, actions);
    }, [actions, key, registerScreenActions]);
}
