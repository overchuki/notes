import { usePathname, useRouter, type Href } from "expo-router";
import {
    createContext,
    useContext,
    useMemo,
    useState,
    type ComponentProps,
    type ReactNode,
} from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
    KeyboardStickyView,
    useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import Animated, {
    FadeIn,
    FadeOut,
    SlideInLeft,
    SlideInRight,
    SlideOutLeft,
    SlideOutRight,
    interpolate,
    useAnimatedStyle,
    useReducedMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconSymbol } from "@/components/ui/icon-symbol";
import {
    folderActionsKey,
    noteActionsKey,
    useNavState,
} from "@/components/nav/NavStateContext";
import {
    NAV_ADD,
    NAV_BAR_BUTTON_SIZE,
    NAV_BAR_COMPACT_BUTTON_SIZE,
    NAV_BAR_COMPACT_ICON_SIZE,
    NAV_BAR_COMPACT_PADDING,
    NAV_BAR_HORIZONTAL_MARGIN,
    NAV_BAR_ICON_SIZE,
    NAV_BAR_KEYBOARD_BOTTOM_MARGIN,
    NAV_BAR_PADDING,
    NAV_BAR_SLOT_COUNT,
    NAV_TABS,
    NAV_TEST_IDS,
    ROUTES,
    formatSaveStatus,
    getBarBottomMargin,
    getNoteRouteId,
    goBackOrHome,
    resolveBarState,
    type NavActionId,
    type ResolvedBarState,
} from "@/constants/nav";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/useColorScheme";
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
};

function actionsKeyFor(state: ResolvedBarState): string {
    switch (state.mode) {
        case "note":
            return noteActionsKey(state.noteId);
        case "folder":
            return folderActionsKey(state.folderId);
        default:
            return "";
    }
}

type BarProgress = { readonly value: number };

const BarProgressContext = createContext<BarProgress | null>(null);

function useBarProgress(): BarProgress {
    const progress = useContext(BarProgressContext);
    if (!progress) {
        throw new Error("BottomNav slot rendered outside the bar animation provider");
    }
    return progress;
}

/** Shared slot/button sizing, half size while the keyboard is open. */
function useBarSlotSizeStyle() {
    const progress = useBarProgress();
    return useAnimatedStyle(() => {
        const size = interpolate(
            progress.value,
            [0, 1],
            [NAV_BAR_BUTTON_SIZE, NAV_BAR_COMPACT_BUTTON_SIZE],
        );
        return { width: size, height: size };
    });
}

function useBarIconScaleStyle() {
    const progress = useBarProgress();
    return useAnimatedStyle(() => {
        const scale = interpolate(
            progress.value,
            [0, 1],
            [1, NAV_BAR_COMPACT_ICON_SIZE / NAV_BAR_ICON_SIZE],
        );
        return { transform: [{ scale }] };
    });
}

type BarSlotProps = {
    children: ReactNode;
};

function BarSlot({ children }: BarSlotProps) {
    const sizeStyle = useBarSlotSizeStyle();
    return <Animated.View style={[styles.buttonSlot, sizeStyle]}>{children}</Animated.View>;
}

type TabButtonProps = {
    testID: string;
    label: string;
    icon: IconName;
    color: string;
    selected: boolean;
    selectedFillColor: string;
    onPress: () => void;
};

function TabButton({
    testID,
    label,
    icon,
    color,
    selected,
    selectedFillColor,
    onPress,
}: TabButtonProps) {
    const iconStyle = useBarIconScaleStyle();
    return (
        <BarSlot>
            <Pressable
                testID={testID}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                onPress={onPress}
                hitSlop={8}
                style={({ pressed }) => [
                    styles.tabButton,
                    selected ? { backgroundColor: selectedFillColor } : undefined,
                    pressed ? styles.buttonPressed : undefined,
                ]}
            >
                <Animated.View style={[styles.iconWrapper, iconStyle]}>
                    <IconSymbol name={icon} size={NAV_BAR_ICON_SIZE} color={color} />
                </Animated.View>
            </Pressable>
        </BarSlot>
    );
}

type ActionButtonProps = {
    testID: string;
    label: string;
    icon: IconName;
    fillColor: string;
    iconColor: string;
    onPress: () => void;
    selected?: boolean;
    destructive?: boolean;
};

/**
 * Filled circular action button used in the bar (back, edit, done, reminder,
 * overflow, and folder actions). Tab buttons remain icon-only and unfilled.
 */
function ActionButton({
    testID,
    label,
    icon,
    fillColor,
    iconColor,
    onPress,
    selected,
    destructive = false,
}: ActionButtonProps) {
    const iconStyle = useBarIconScaleStyle();
    return (
        <BarSlot>
            <Pressable
                testID={testID}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={selected === undefined ? undefined : { selected }}
                onPress={onPress}
                hitSlop={8}
                style={({ pressed }) => [
                    styles.actionButton,
                    { backgroundColor: fillColor },
                    pressed ? styles.buttonPressed : undefined,
                ]}
            >
                <Animated.View style={[styles.iconWrapper, iconStyle]}>
                    <IconSymbol
                        name={icon}
                        size={NAV_BAR_ICON_SIZE}
                        color={destructive ? "#d33b3b" : iconColor}
                    />
                </Animated.View>
            </Pressable>
        </BarSlot>
    );
}

type MenuItemButtonProps = {
    testID: string;
    label: string;
    icon: IconName;
    color: string;
    onPress: () => void;
    destructive?: boolean;
};

function MenuItemButton({
    testID,
    label,
    icon,
    color,
    onPress,
    destructive = false,
}: MenuItemButtonProps) {
    return (
        <View style={styles.menuItemSlot}>
            <Pressable
                testID={testID}
                accessibilityRole="button"
                accessibilityLabel={label}
                onPress={onPress}
                hitSlop={8}
                style={({ pressed }) => [
                    styles.menuItemButton,
                    pressed ? styles.buttonPressed : undefined,
                ]}
            >
                <IconSymbol
                    name={icon}
                    size={22}
                    color={destructive ? "#d33b3b" : color}
                />
                <Text
                    numberOfLines={1}
                    style={[
                        styles.menuItemText,
                        { color: destructive ? "#d33b3b" : color },
                    ]}
                >
                    {label}
                </Text>
            </Pressable>
        </View>
    );
}

function BarSpacer() {
    const sizeStyle = useBarSlotSizeStyle();
    return <Animated.View style={[styles.buttonSlot, sizeStyle]} pointerEvents="none" />;
}

type AddButtonProps = {
    onPress: () => void;
    fillColor: string;
    iconColor: string;
};

function AddButton({ onPress, fillColor, iconColor }: AddButtonProps) {
    const iconStyle = useBarIconScaleStyle();
    return (
        <BarSlot>
            <Pressable
                testID={NAV_TEST_IDS.add}
                accessibilityRole="button"
                accessibilityLabel={NAV_ADD.label}
                onPress={onPress}
                hitSlop={8}
                style={({ pressed }) => [
                    styles.addButton,
                    pressed ? styles.buttonPressed : undefined,
                ]}
            >
                <View
                    testID={NAV_TEST_IDS.addCircle}
                    style={[styles.actionButton, { backgroundColor: fillColor }]}
                >
                    <Animated.View style={[styles.iconWrapper, iconStyle]}>
                        <IconSymbol
                            name={NAV_ADD.icon}
                            size={NAV_BAR_ICON_SIZE}
                            color={iconColor}
                        />
                    </Animated.View>
                </View>
            </Pressable>
        </BarSlot>
    );
}

type BarScene = ResolvedBarState["mode"];

// Short duration keeps scene slides snappy without feeling choppy.
const SLIDE_DURATION = 140;

function enteringAnimationFor(scene: BarScene, animated: boolean) {
    if (!animated) return undefined;
    // Forward navigation (note/folder) slides in from the right; returning to
    // the tabs slides in from the left, mirroring the outgoing scene. The row
    // is keyed by scene, so tab switches and note view/edit changes do not
    // remount or replay this animation (no flashing).
    return (scene === "tabs" ? SlideInLeft : SlideInRight).duration(SLIDE_DURATION);
}

function exitingAnimationFor(scene: BarScene, animated: boolean) {
    if (!animated) return undefined;
    return (scene === "tabs" ? SlideOutLeft : SlideOutRight).duration(SLIDE_DURATION);
}

export function BottomNav() {
    const pathname = usePathname();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    // Track the keyboard's own animation progress so shrinking/growing starts
    // immediately as it begins opening/closing instead of waiting for
    // `isVisible` to flip at the end of the transition.
    const { progress: keyboardProgress } = useReanimatedKeyboardAnimation();
    const reducedMotion = useReducedMotion();
    const colorScheme = useColorScheme() ?? "light";
    const colors = Colors[colorScheme];
    // Faint tinted fill behind the selected tab; theme tints are 6-digit hex.
    const selectedTabFill = `${colors.tint}1F`;

    const closedBottomMargin = getBarBottomMargin(insets.bottom);
    const barSizeStyle = useAnimatedStyle(() => {
        const padding = interpolate(
            keyboardProgress.value,
            [0, 1],
            [NAV_BAR_PADDING, NAV_BAR_COMPACT_PADDING],
        );
        const marginBottom = interpolate(
            keyboardProgress.value,
            [0, 1],
            [closedBottomMargin, NAV_BAR_KEYBOARD_BOTTOM_MARGIN],
        );
        return {
            paddingHorizontal: padding,
            paddingVertical: padding,
            marginBottom,
        };
    });

    const { noteBarStates, getScreenActions } = useNavState();
    const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);

    const noteId = getNoteRouteId(pathname);
    const noteBarState = noteId ? (noteBarStates[noteId] ?? null) : null;
    const barState = useMemo(
        () => resolveBarState(pathname, noteBarState),
        [noteBarState, pathname],
    );
    const scene = barState?.mode ?? null;

    // The overflow menu is keyed by an identity that includes the route and
    // bar kind. The bar stays mounted across screens and keyboard changes (no
    // remount/fade flash); deriving openness from that identity means a menu
    // opened before a route change no longer matches after navigation.
    const menuIdentity = barState ? `${pathname}:${barState.kind}` : null;

    if (!barState || !scene) {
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

    const createNote = () => {
        closeMenu();
        router.push(ROUTES.newNote(createUuid()) as Href);
    };

    const selectTab = (route: string) => {
        closeMenu();
        if (pathname === route) return;
        router.replace(route as Href);
    };

    const saveStatusText =
        barState.mode === "note" &&
        (barState.kind === "note-edit" || barState.kind === "new-note")
            ? formatSaveStatus(barState.saveState, barState.savedAt)
            : null;
    const showSaveSlot =
        barState.mode === "note" &&
        (barState.kind === "note-edit" || barState.kind === "new-note");

    // Fixed four-slot layout: extra actions live in the overflow menu and
    // empty slots stay reserved so controls never shift width between states.
    const secondaryActions: NavActionId[] =
        barState.mode === "note"
            ? barState.actions.filter((action) => {
                  if (barState.kind === "note-view") {
                      return action === "star" || action === "delete";
                  }
                  return (
                      action === "reminder" || action === "star" || action === "delete"
                  );
              })
            : barState.mode === "folder"
              ? barState.actions.filter(
                    (action) =>
                        action === "rename-folder" || action === "delete-folder",
                )
              : [];
    const secondarySet = new Set<NavActionId>(secondaryActions);
    const primaryActions = barState.actions.filter(
        (action) => !secondarySet.has(action),
    );
    const filledSlots =
        primaryActions.length +
        (showSaveSlot ? 1 : 0) +
        (secondaryActions.length > 0 ? 1 : 0);
    const spacerCount = Math.max(0, NAV_BAR_SLOT_COUNT - filledSlots);

    const animated = !reducedMotion;
    const entering = enteringAnimationFor(scene, animated);
    const exiting = exitingAnimationFor(scene, animated);

    return (
        <BarProgressContext.Provider value={keyboardProgress}>
            <KeyboardStickyView style={styles.sticky} pointerEvents="box-none">
                <Animated.View
                    testID={NAV_TEST_IDS.bar}
                    style={[
                        styles.container,
                        {
                            backgroundColor: colors.background,
                            borderColor: colors.icon,
                            shadowColor: "#000",
                        },
                        barSizeStyle,
                    ]}
                >
                {barState.mode !== "tabs" && menuOpen && secondaryActions.length > 0 ? (
                    <Animated.View
                        testID={NAV_TEST_IDS.menu}
                        entering={animated ? FadeIn : undefined}
                        exiting={animated ? FadeOut : undefined}
                        style={[
                            styles.menu,
                            { backgroundColor: colors.background, borderColor: colors.icon },
                        ]}
                    >
                        {secondaryActions.map((action) => {
                            const meta = ACTION_META[action];
                            return (
                                <MenuItemButton
                                    key={action}
                                    testID={NAV_TEST_IDS.action(action)}
                                    label={meta.label}
                                    icon={meta.icon}
                                    color={colors.text}
                                    destructive={
                                        action === "delete" || action === "delete-folder"
                                    }
                                    onPress={() => runAction(action)}
                                />
                            );
                        })}
                    </Animated.View>
                ) : null}

                <View style={styles.rowClip}>
                    <Animated.View
                        key={scene}
                        testID={NAV_TEST_IDS.row}
                        entering={entering}
                        exiting={exiting}
                        style={styles.row}
                    >
                        {barState.mode === "tabs" ? (
                        <>
                            {NAV_TABS.map((tab) => {
                                const active = barState.tabId === tab.id;
                                return (
                                    <TabButton
                                        key={tab.id}
                                        testID={NAV_TEST_IDS.tab(tab.id)}
                                        label={tab.label}
                                        icon={active ? tab.icon : tab.iconOutline}
                                        color={active ? colors.tint : colors.icon}
                                        selected={active}
                                        selectedFillColor={selectedTabFill}
                                        onPress={() => selectTab(tab.route)}
                                    />
                                );
                            })}
                            <AddButton
                                fillColor={colors.tint}
                                iconColor={colors.background}
                                onPress={createNote}
                            />
                        </>
                    ) : (
                        <>
                            {primaryActions.map((action) => {
                                const meta = ACTION_META[action];
                                return (
                                    <ActionButton
                                        key={action}
                                        testID={NAV_TEST_IDS.action(action)}
                                        label={meta.label}
                                        icon={meta.icon}
                                        fillColor={colors.tint}
                                        iconColor={colors.background}
                                        onPress={() => runAction(action)}
                                    />
                                );
                            })}
                            {showSaveSlot ? (
                                <View style={styles.saveSlot}>
                                    {saveStatusText ? (
                                        barState.mode === "note" &&
                                        barState.saveState === "error" ? (
                                            <Pressable
                                                testID={NAV_TEST_IDS.saveStatus}
                                                accessibilityRole="button"
                                                accessibilityLabel={saveStatusText}
                                                onPress={() =>
                                                    getScreenActions(actionKey).retry?.()
                                                }
                                                style={styles.saveStatusButton}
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
                                                    { color: colors.icon },
                                                ]}
                                            >
                                                {saveStatusText}
                                            </Text>
                                        )
                                    ) : null}
                                </View>
                            ) : null}
                            {secondaryActions.length > 0 ? (
                                <ActionButton
                                    testID={NAV_TEST_IDS.more}
                                    label="More options"
                                    icon="ellipsis"
                                    fillColor={colors.tint}
                                    iconColor={colors.background}
                                    selected={menuOpen}
                                    onPress={() =>
                                        setOpenMenuKey(menuOpen ? null : menuIdentity)
                                    }
                                />
                            ) : null}
                            {Array.from({ length: spacerCount }, (_, index) => (
                                <BarSpacer key={`spacer-${index}`} />
                            ))}
                        </>
                    )}
                    </Animated.View>
                </View>
                </Animated.View>
            </KeyboardStickyView>
        </BarProgressContext.Provider>
    );
}

const styles = StyleSheet.create({
    sticky: {
        position: "absolute",
        left: NAV_BAR_HORIZONTAL_MARGIN,
        right: NAV_BAR_HORIZONTAL_MARGIN,
        bottom: 0,
        zIndex: 20,
        elevation: 20,
    },
    container: {
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 999,
        shadowOpacity: 0.16,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 8,
    },
    /**
     * Clips the scene slide to the capsule so exiting/entering buttons can
     * never render outside the floating bar. The overflow menu sits outside
     * this clip so it can still open above the bar.
     */
    rowClip: {
        width: "100%",
        overflow: "hidden",
        borderRadius: NAV_BAR_BUTTON_SIZE / 2,
    },
    row: {
        width: "100%",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    buttonSlot: {
        alignItems: "center",
        justifyContent: "center",
    },
    menuItemSlot: {
        alignSelf: "stretch",
    },
    iconWrapper: {
        alignItems: "center",
        justifyContent: "center",
    },
    /** Fills the animated slot/button footprint, icon-only. */
    tabButton: {
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 999,
    },
    buttonPressed: {
        opacity: 0.6,
    },
    /** Filled circular action button (+ and bar actions share this style). */
    actionButton: {
        width: "100%",
        height: "100%",
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
    },
    /** Same footprint as every other bar button so all slots stay even. */
    addButton: {
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
    },
    menuItemButton: {
        width: "100%",
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 8,
        borderRadius: 12,
    },
    menuItemText: {
        fontSize: 13,
        fontWeight: "600",
        flexShrink: 1,
    },
    menu: {
        alignSelf: "flex-end",
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 14,
        padding: 4,
        marginBottom: 6,
        minWidth: 170,
    },
    saveSlot: {
        width: 66,
        minWidth: 0,
        alignItems: "center",
        justifyContent: "center",
    },
    saveStatusButton: {
        width: "100%",
        minHeight: 44,
        paddingHorizontal: 4,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 18,
    },
    saveStatusText: {
        fontSize: 12,
        fontWeight: "600",
        textAlign: "center",
    },
});

export default BottomNav;
