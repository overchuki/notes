import { usePathname, useRouter, type Href } from "expo-router";
import { useMemo, useState, type ComponentProps } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import Animated, { FadeIn, FadeOut, LinearTransition, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconSymbol } from "@/components/ui/icon-symbol";
import {
    CALENDAR_ACTIONS_KEY,
    STATIC_NOTES_ACTIONS_KEY,
    folderActionsKey,
    noteActionsKey,
    useNavState,
} from "@/components/nav/NavStateContext";
import {
    NAV_ADD,
    NAV_TABS,
    NAV_TEST_IDS,
    ROUTES,
    formatSaveStatus,
    getNoteRouteId,
    goBackOrHome,
    resolveBarState,
    type NavActionId,
    type ResolvedBarState,
} from "@/constants/nav";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/useColorScheme";
import { useCompactKeyboard } from "@/hooks/useBarInsets";
import { createUuid } from "@/utils/id";

type IconName = ComponentProps<typeof IconSymbol>["name"];

const ACTION_META: Record<NavActionId, { label: string; icon: IconName }> = {
    back: { label: "Back", icon: "chevron.left" },
    edit: { label: "Edit", icon: "pencil" },
    done: { label: "Done", icon: "checkmark" },
    reminder: { label: "Reminder", icon: "bell" },
    star: { label: "Star", icon: "star" },
    delete: { label: "Delete note", icon: "trash" },
    "new-note": { label: "New note in folder", icon: "square.and.pencil" },
    "new-folder": { label: "New folder", icon: "folder.badge.plus" },
    "rename-folder": { label: "Rename folder", icon: "pencil" },
    "delete-folder": { label: "Delete folder", icon: "trash" },
    "copy-static-note": { label: "Copy to my notes", icon: "doc.text" },
};

function actionsKeyFor(state: ResolvedBarState): string {
    switch (state.mode) {
        case "note":
            return noteActionsKey(state.noteId);
        case "folder":
            return folderActionsKey(state.folderId);
        case "static-notes":
            return STATIC_NOTES_ACTIONS_KEY;
        case "tabs":
            return state.tabId === "calendar" ? CALENDAR_ACTIONS_KEY : "";
        default:
            return "";
    }
}

type BarButtonProps = {
    testID: string;
    label: string;
    icon: IconName;
    color: string;
    onPress: () => void;
    reducedMotion: boolean;
    selected?: boolean;
    showText?: boolean;
    destructive?: boolean;
};

function BarButton({
    testID,
    label,
    icon,
    color,
    onPress,
    reducedMotion,
    selected,
    showText = false,
    destructive = false,
}: BarButtonProps) {
    return (
        <Animated.View
            entering={reducedMotion ? undefined : FadeIn}
            exiting={reducedMotion ? undefined : FadeOut}
            layout={reducedMotion ? undefined : LinearTransition}
        >
            <Pressable
                testID={testID}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={selected === undefined ? undefined : { selected }}
                onPress={onPress}
                hitSlop={8}
                style={({ pressed }) => [
                    styles.button,
                    showText ? styles.buttonWithText : undefined,
                    pressed ? styles.buttonPressed : undefined,
                ]}
            >
                <IconSymbol
                    name={icon}
                    size={22}
                    color={destructive ? "#d33b3b" : color}
                />
                {showText ? (
                    <Text
                        numberOfLines={1}
                        style={[
                            styles.buttonText,
                            { color: destructive ? "#d33b3b" : color },
                        ]}
                    >
                        {label}
                    </Text>
                ) : null}
            </Pressable>
        </Animated.View>
    );
}

export function BottomNav() {
    const pathname = usePathname();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const compact = useCompactKeyboard();
    const reducedMotion = useReducedMotion();
    const colorScheme = useColorScheme() ?? "light";
    const colors = Colors[colorScheme];

    const { noteBarStates, getScreenActions } = useNavState();
    const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);

    const noteId = getNoteRouteId(pathname);
    const noteBarState = noteId ? (noteBarStates[noteId] ?? null) : null;
    const barState = useMemo(
        () => resolveBarState(pathname, noteBarState),
        [noteBarState, pathname],
    );

    // The overflow menu is keyed by an identity that includes the route,
    // bar kind, and keyboard mode. The bar stays
    // mounted outside the Stack, so deriving openness from that identity —
    // rather than resetting state in an effect — means a menu opened
    // before a hardware/swipe-back exit can never match again on re-entry.
    const routeKindKey = barState ? `${pathname}:${barState.kind}` : null;
    const menuIdentity = routeKindKey ? `${routeKindKey}|${compact}` : null;

    if (!barState) {
        return null;
    }

    if (compact && barState.mode === "tabs") {
        return null;
    }

    const actionKey = actionsKeyFor(barState);
    const menuOpen = menuIdentity !== null && openMenuKey === menuIdentity;
    const closeMenu = () => setOpenMenuKey(null);

    const runAction = (action: NavActionId) => {
        closeMenu();
        const handler = getScreenActions(actionKey)[action];
        if (handler) {
            handler();
            return;
        }
        if (action === "back") {
            goBackOrHome(router);
            return;
        }
        // Every other rendered action must be registered by its screen.
        // Surface a missing registration in development instead of silently
        // swallowing the tap (which previously masked dead buttons).
        if (__DEV__) {
            console.warn(
                `BottomNav: no screen handler registered for action "${action}" (key "${actionKey}")`,
            );
        }
    };

    const openNewNote = (folderId?: string | null) => {
        router.push(ROUTES.newNote(createUuid(), folderId) as Href);
    };

    const actionSlot = barState.mode === "tabs" ? barState.actionSlot : null;
    const actionSlotTab =
        barState.mode === "tabs" && barState.tabId === "calendar" ? "calendar" : "files";

    const handleActionSlot = () => {
        if (!actionSlot) return;
        if (actionSlot.route) {
            router.push(actionSlot.route as Href);
            return;
        }
        getScreenActions(CALENDAR_ACTIONS_KEY).today?.();
    };

    const selectTab = (route: string) => {
        if (pathname === route) return;
        router.replace(route as Href);
    };

    const saveStatusText =
        barState.mode === "note" &&
        (barState.kind === "note-edit" || barState.kind === "new-note")
            ? formatSaveStatus(barState.saveState, barState.savedAt)
            : null;

    const destructiveActions = barState.actions.filter(
        (action) => action === "delete" || action === "delete-folder",
    );
    const compactEdit = compact && (barState.kind === "note-edit" || barState.kind === "new-note");
    const secondaryActions: NavActionId[] = compactEdit
        ? barState.actions.filter(
              (action) =>
                  action === "reminder" || action === "star" || action === "delete",
          )
        : destructiveActions;
    const secondarySet = new Set<NavActionId>(secondaryActions);
    const primaryActions = barState.actions.filter(
        (action) => !secondarySet.has(action),
    );

    const layoutTransition = reducedMotion ? undefined : LinearTransition;

    return (
        <KeyboardStickyView style={styles.sticky} pointerEvents="box-none">
            <View
                testID={NAV_TEST_IDS.bar}
                style={[
                    styles.container,
                    {
                        marginBottom: compact ? 6 : Math.max(insets.bottom, 8),
                        backgroundColor: colors.background,
                        borderColor: colors.icon,
                        shadowColor: "#000",
                    },
                ]}
            >
                {barState.mode !== "tabs" && menuOpen && secondaryActions.length > 0 ? (
                    <Animated.View
                        testID={NAV_TEST_IDS.menu}
                        entering={reducedMotion ? undefined : FadeIn}
                        exiting={reducedMotion ? undefined : FadeOut}
                        layout={layoutTransition}
                        style={[
                            styles.menu,
                            { backgroundColor: colors.background, borderColor: colors.icon },
                        ]}
                    >
                        {secondaryActions.map((action) => {
                            const meta = ACTION_META[action];
                            return (
                                <BarButton
                                    key={action}
                                    testID={NAV_TEST_IDS.action(action)}
                                    label={meta.label}
                                    icon={meta.icon}
                                    color={colors.text}
                                    reducedMotion={reducedMotion}
                                    destructive={
                                        action === "delete" || action === "delete-folder"
                                    }
                                    showText
                                    onPress={() => runAction(action)}
                                />
                            );
                        })}
                    </Animated.View>
                ) : null}

                <Animated.View layout={layoutTransition} style={styles.row}>
                    {barState.mode === "tabs" && !compact ? (
                        <>
                            <View style={styles.group}>
                                {NAV_TABS.map((tab) => {
                                    const active = barState.tabId === tab.id;
                                    return (
                                        <BarButton
                                            key={tab.id}
                                            testID={NAV_TEST_IDS.tab(tab.id)}
                                            label={tab.label}
                                            icon={active ? tab.icon : tab.iconOutline}
                                            color={active ? colors.tint : colors.icon}
                                            selected={active}
                                            showText
                                            reducedMotion={reducedMotion}
                                            onPress={() => selectTab(tab.route)}
                                        />
                                    );
                                })}
                            </View>
                            <View style={styles.group}>
                                {barState.showAdd ? (
                                    <BarButton
                                        testID={NAV_TEST_IDS.add}
                                        label={NAV_ADD.label}
                                        icon={NAV_ADD.icon}
                                        color={colors.tint}
                                        reducedMotion={reducedMotion}
                                        onPress={() => openNewNote()}
                                    />
                                ) : null}
                                {actionSlot ? (
                                    <BarButton
                                        testID={NAV_TEST_IDS.actionSlot(actionSlotTab)}
                                        label={actionSlot.label}
                                        icon={actionSlot.icon}
                                        color={colors.icon}
                                        reducedMotion={reducedMotion}
                                        onPress={handleActionSlot}
                                    />
                                ) : null}
                            </View>
                        </>
                    ) : (
                        <View style={styles.group}>
                            {primaryActions.map((action) => {
                                const meta = ACTION_META[action];
                                return (
                                    <BarButton
                                        key={action}
                                        testID={NAV_TEST_IDS.action(action)}
                                        label={meta.label}
                                        icon={meta.icon}
                                        color={colors.text}
                                        reducedMotion={reducedMotion}
                                        onPress={() => runAction(action)}
                                    />
                                );
                            })}
                            {saveStatusText ? (
                                <Animated.View
                                    entering={reducedMotion ? undefined : FadeIn}
                                    exiting={reducedMotion ? undefined : FadeOut}
                                    layout={layoutTransition}
                                >
                                    {barState.mode === "note" && barState.saveState === "error" ? (
                                        <Pressable
                                            testID={NAV_TEST_IDS.saveStatus}
                                            accessibilityRole="button"
                                            accessibilityLabel={saveStatusText}
                                            onPress={() => getScreenActions(actionKey).retry?.()}
                                            style={styles.saveStatus}
                                        >
                                            <Text
                                                numberOfLines={1}
                                                style={[
                                                    styles.saveStatusText,
                                                    { color: "#d33b3b" },
                                                ]}
                                            >
                                                {saveStatusText}
                                            </Text>
                                        </Pressable>
                                    ) : (
                                        <Text
                                            testID={NAV_TEST_IDS.saveStatus}
                                            accessibilityLabel={saveStatusText}
                                            numberOfLines={1}
                                            style={[
                                                styles.saveStatusText,
                                                styles.saveStatus,
                                                { color: colors.icon },
                                            ]}
                                        >
                                            {saveStatusText}
                                        </Text>
                                    )}
                                </Animated.View>
                            ) : null}
                            {secondaryActions.length > 0 && barState.mode !== "tabs" ? (
                                <BarButton
                                    testID={NAV_TEST_IDS.more}
                                    label="More options"
                                    icon="ellipsis"
                                    color={colors.text}
                                    reducedMotion={reducedMotion}
                                    selected={menuOpen}
                                    onPress={() =>
                                        setOpenMenuKey(menuOpen ? null : menuIdentity)
                                    }
                                />
                            ) : null}
                        </View>
                    )}
                </Animated.View>
            </View>
        </KeyboardStickyView>
    );
}

const styles = StyleSheet.create({
    sticky: {
        position: "absolute",
        left: 12,
        right: 12,
        bottom: 0,
        zIndex: 20,
        elevation: 20,
    },
    container: {
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 22,
        paddingHorizontal: 8,
        paddingVertical: 6,
        shadowOpacity: 0.16,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 8,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 4,
    },
    group: {
        flexDirection: "row",
        alignItems: "center",
        gap: 2,
    },
    button: {
        minWidth: 42,
        minHeight: 44,
        paddingHorizontal: 8,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 14,
    },
    buttonWithText: {
        minWidth: 58,
        paddingHorizontal: 6,
        gap: 2,
    },
    buttonPressed: {
        opacity: 0.6,
    },
    buttonText: {
        fontSize: 10,
        fontWeight: "600",
        maxWidth: 88,
    },
    menu: {
        alignSelf: "flex-end",
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 14,
        padding: 4,
        marginBottom: 6,
        minWidth: 170,
    },
    saveStatus: {
        minHeight: 44,
        paddingHorizontal: 6,
        alignItems: "center",
        justifyContent: "center",
    },
    saveStatusText: {
        fontSize: 12,
        fontWeight: "600",
    },
});

export default BottomNav;
