import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    NAV_BAR_COMPACT_HEIGHT,
    NAV_BAR_CONTENT_EXTRA,
    NAV_BAR_HEIGHT,
    NAV_BAR_MARGIN,
} from "@/constants/nav";

const selectKeyboardVisible = (state: { isVisible: boolean }) => state.isVisible;

export function useCompactKeyboard(): boolean {
    return useKeyboardState(selectKeyboardVisible);
}

/**
 * Shared safe-area/bar measurements. The compact bar sits above the keyboard,
 * so the bottom safe-area inset is not added a second time in compact mode.
 */
export function useBarInsets() {
    const insets = useSafeAreaInsets();
    const compact = useCompactKeyboard();
    const barHeight = compact ? NAV_BAR_COMPACT_HEIGHT : NAV_BAR_HEIGHT;

    return {
        top: insets.top,
        bottom: insets.bottom,
        compact,
        barHeight,
        screenBottomPadding:
            barHeight + NAV_BAR_MARGIN + NAV_BAR_CONTENT_EXTRA + (compact ? 0 : insets.bottom),
    };
}
