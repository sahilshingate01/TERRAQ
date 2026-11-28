import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { GameProvider } from '@/context/GameContext';
import { useColorScheme } from '@/hooks/useColorScheme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({});

  useEffect(() => {
    SplashScreen.hideAsync();
  }, [loaded]);

  return (
    <GameProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="auth"
            options={{
              title: 'Runner Account',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="run/[id]"
            options={{
              title: 'Run & Conquest Report',
              presentation: 'card',
            }}
          />
          <Stack.Screen
            name="+not-found"
            options={{
              title: 'Oops!',
              presentation: 'modal',
            }}
          />
        </Stack>
      </ThemeProvider>
    </GameProvider>
  );
}
