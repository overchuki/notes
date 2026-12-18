/**
 * Shared Jest setup for native component tests.
 *
 * Keep this file small. Mock a native module here only when a test cannot use
 * the mock shipped by jest-expo, and document why next to the mock.
 */

// `react-native-keyboard-controller` talks to a native module that jest-expo
// does not ship. Replace it with lightweight JS equivalents so layouts and
// keyboard-state branches can be exercised in RNTL/integration tests.
jest.mock("react-native-keyboard-controller", () => {
    const React = require("react");
    const { ScrollView, View } = require("react-native");

    const keyboardState = { isVisible: false, height: 0, progress: 0 };

    return {
        KeyboardProvider: ({ children }: { children: React.ReactNode }) =>
            React.createElement(React.Fragment, null, children),
        KeyboardStickyView: React.forwardRef(
            (
                { children, ...props }: { children?: React.ReactNode; [key: string]: unknown },
                ref: unknown,
            ) => React.createElement(View, { ...props, ref }, children),
        ),
        KeyboardAwareScrollView: React.forwardRef(
            (
                { children, ...props }: { children?: React.ReactNode; [key: string]: unknown },
                ref: unknown,
            ) => React.createElement(ScrollView, { ...props, ref }, children),
        ),
        KeyboardAvoidingView: View,
        useKeyboardState: jest.fn((selector?: (state: typeof keyboardState) => unknown) =>
            selector ? selector(keyboardState) : keyboardState,
        ),
        useReanimatedKeyboardAnimation: jest.fn(() => ({
            height: { value: 0 },
            progress: { value: 0 },
        })),
        KeyboardController: {
            setInputMode: jest.fn(),
            setDefaultMode: jest.fn(),
            dismiss: jest.fn().mockResolvedValue(undefined),
            isVisible: jest.fn(() => false),
        },
    };
});

// Reanimated's packaged mock initializes the native worklets module, which is
// unavailable under jest-expo. Provide a small JS mock for both entry points so
// component tests and expo-router/testing-library's own mock setup agree.
function mockReanimatedModule() {
    const React = require("react");
    const RN = require("react-native");
    const animation = () => {
        const builder: Record<string, unknown> = {};
        builder.duration = (duration?: number) => {
            builder.lastDuration = duration;
            return builder;
        };
        builder.delay = () => builder;
        builder.springify = () => builder;
        builder.damping = () => builder;
        builder.stiffness = () => builder;
        builder.withInitialValues = () => builder;
        builder.reduceMotion = () => builder;
        builder.build = () => ({});
        return builder;
    };
    const Animated = {
        View: RN.View,
        Text: RN.Text,
        Image: RN.Image,
        ScrollView: RN.ScrollView,
        FlatList: RN.FlatList,
        createAnimatedComponent: (component: unknown) => component,
        call: () => {},
    };
    return {
        __esModule: true,
        default: Animated,
        View: RN.View,
        Text: RN.Text,
        Image: RN.Image,
        ScrollView: RN.ScrollView,
        FlatList: RN.FlatList,
        createAnimatedComponent: (component: unknown) => component,
        useReducedMotion: () => false,
        useSharedValue: (value: unknown) => ({
            value,
            get: () => value,
            set: (next: unknown) => {
                if (typeof next === "function") value = next(value);
                else value = next;
            },
        }),
        useAnimatedStyle: (factory: () => unknown) => factory(),
        useDerivedValue: (factory: () => unknown) => ({ value: factory() }),
        useAnimatedRef: () => React.createRef(),
        useAnimatedScrollHandler: () => () => {},
        withTiming: (value: unknown) => value,
        withSpring: (value: unknown) => value,
        withDelay: (_delay: number, value: unknown) => value,
        interpolate: (value: number, inputRange: number[], outputRange: number[]) => {
            if (value <= inputRange[0]) return outputRange[0];
            const last = inputRange.length - 1;
            if (value >= inputRange[last]) return outputRange[last];
            for (let index = 0; index < last; index += 1) {
                if (value <= inputRange[index + 1]) {
                    const span = inputRange[index + 1] - inputRange[index];
                    const progress = span === 0 ? 0 : (value - inputRange[index]) / span;
                    return (
                        outputRange[index] +
                        progress * (outputRange[index + 1] - outputRange[index])
                    );
                }
            }
            return outputRange[last];
        },
        Extrapolation: { CLAMP: "clamp", EXTEND: "extend", IDENTITY: "identity" },
        ReduceMotion: { System: "system", Always: "always", Never: "never" },
        FadeIn: animation(),
        FadeOut: animation(),
        LinearTransition: animation(),
        SlideInLeft: animation(),
        SlideInRight: animation(),
        SlideOutLeft: animation(),
        SlideOutRight: animation(),
    };
}

jest.mock("react-native-reanimated/mock", () => mockReanimatedModule());
jest.mock("react-native-reanimated", () => mockReanimatedModule());
