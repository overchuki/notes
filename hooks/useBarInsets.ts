import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    NAV_BAR_COMPACT_HEIGHT,
    NAV_BAR_CONTENT_EXTRA,
    NAV_BAR_HEIGHT,
    NAV_BAR_KEYBOARD_BOTTOM_MARGIN,
    NAV_BAR_MARGIN,
    getBarBottomMargin,
} from "@/constants/nav";

const selectKeyboardVisible = (state: { isVisible: boolean }) => state.isVisible;

export function useCompactKeyboard(): boolean {
    return useKeyboardState(selectKeyboardVisible);
}

/**
 * Shared safe-area/bar measurements. When the keyboard is open the bar halves
 * in height and sits with a minimal offset above the keyboard, so the bottom
 * safe-area inset is not counted a second time in compact mode.
 */
export function useBarInsets() {
    const insets = useSafeAreaInsets();
    const compact = useCompactKeyboard();
    const barHeight = compact ? NAV_BAR_COMPACT_HEIGHT : NAV_BAR_HEIGHT;
    const barBottomMargin = compact
        ? NAV_BAR_KEYBOARD_BOTTOM_MARGIN
        : getBarBottomMargin(insets.bottom);

    return {
        top: insets.top,
        bottom: insets.bottom,
        compact,
        barHeight,
        screenBottomPadding:
            barHeight + NAV_BAR_MARGIN + NAV_BAR_CONTENT_EXTRA + barBottomMargin,
    };
}
