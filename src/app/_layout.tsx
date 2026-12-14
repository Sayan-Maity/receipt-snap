import { BiometricGate } from "@/components/BiometricGate";
import { COLORS, FONTS } from "@/constants/theme";
import { useExpenseStore } from "@/store/useExpenseStore";
import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { StatusBar } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const hydrated = useExpenseStore((s) => s.hydrated);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const ready = (fontsLoaded || Boolean(fontError)) && hydrated;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <BiometricGate>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.card },
            headerTitleStyle: { fontFamily: FONTS.bold, color: COLORS.text },
            headerTintColor: COLORS.primary,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="add"
            options={{
              presentation: "modal",
              title: "Add Expense",
            }}
          />
          <Stack.Screen
            name="expense/[id]"
            options={{ title: "Expense Details" }}
          />
        </Stack>
      </BiometricGate>
    </SafeAreaProvider>
  );
}
