import { renderHook } from "@testing-library/react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
    NAV_BAR_COMPACT_HEIGHT,
    NAV_BAR_CONTENT_EXTRA,
    NAV_BAR_HEIGHT,
    NAV_BAR_KEYBOARD_BOTTOM_MARGIN,
    NAV_BAR_MARGIN,
    getBarBottomMargin,
} from "@/constants/nav";
import { useBarInsets } from "@/hooks/useBarInsets";

const metrics = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

function setKeyboardVisible(isVisible: boolean) {
    jest.mocked(useKeyboardState).mockImplementation((selector) =>
        selector
            ? selector({
                  isVisible,
                  height: isVisible ? 300 : 0,
                  duration: 0,
                  timestamp: 0,
                  target: 0,
                  type: "default",
                  appearance: "light",
              } as never)
            : (undefined as never),
    );
}

async function renderInsets() {
    return renderHook(() => useBarInsets(), {
        wrapper: ({ children }) => (
            <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
        ),
    });
}

describe("useBarInsets", () => {
    afterEach(() => {
        setKeyboardVisible(false);
    });

    it("uses the full bar height plus the bottom offset when the keyboard is hidden", async () => {
        setKeyboardVisible(false);
        const { result } = await renderInsets();

        expect(result.current.compact).toBe(false);
        expect(result.current.top).toBe(44);
        expect(result.current.bottom).toBe(34);
        expect(result.current.barHeight).toBe(NAV_BAR_HEIGHT);
        expect(result.current.screenBottomPadding).toBe(
            NAV_BAR_HEIGHT +
                NAV_BAR_MARGIN +
                NAV_BAR_CONTENT_EXTRA +
                getBarBottomMargin(34),
        );
    });

    it("halves the bar height and uses a minimal offset when the keyboard is open", async () => {
        setKeyboardVisible(true);
        const { result } = await renderInsets();

        expect(result.current.compact).toBe(true);
        expect(result.current.barHeight).toBe(NAV_BAR_COMPACT_HEIGHT);
        expect(result.current.barHeight).toBe(NAV_BAR_HEIGHT / 2);
        expect(result.current.screenBottomPadding).toBe(
            NAV_BAR_COMPACT_HEIGHT +
                NAV_BAR_MARGIN +
                NAV_BAR_CONTENT_EXTRA +
                NAV_BAR_KEYBOARD_BOTTOM_MARGIN,
        );
    });
});
