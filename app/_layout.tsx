import { useColorScheme } from "@/hooks/useColorScheme";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import "react-native-reanimated";

import { BottomNav } from "@/components/BottomNav";
import { NavStateProvider } from "@/components/nav/NavStateContext";

export default function RootLayout() {
    return (
        <KeyboardProvider>
            <ThemeProvider value={useColorScheme() === "dark" ? DarkTheme : DefaultTheme}>
                <NavStateProvider>
                    <View style={{ flex: 1 }}>
                        <Stack screenOptions={{ headerShown: false }}>
                            <Stack.Screen name="index" options={{ headerShown: false, animation: "none" }} />
                            <Stack.Screen name="calendar" options={{ headerShown: false, animation: "none" }} />
                            <Stack.Screen name="settings" options={{ headerShown: false, animation: "none" }} />
                            <Stack.Screen name="note/[id]" options={{ headerShown: false }} />
                            <Stack.Screen name="folder/[id]" options={{ headerShown: false }} />
                            <Stack.Screen name="static-notes" options={{ headerShown: false }} />
                        </Stack>
                        <BottomNav />
                    </View>
                </NavStateProvider>
            </ThemeProvider>
        </KeyboardProvider>
    );
}
