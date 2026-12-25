import { tally } from './src/tally';
import { Numbers } from './src/screens/Numbers';
import { BottomTabBar, createBottomTabNavigator, type BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import { DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef, type NavigationState } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SofiaSans_400Regular } from '@expo-google-fonts/sofia-sans/400Regular';
import { SofiaSans_600SemiBold } from '@expo-google-fonts/sofia-sans/600SemiBold';
import { SofiaSans_800ExtraBold } from '@expo-google-fonts/sofia-sans/800ExtraBold';
import { SofiaSansExtraCondensed_800ExtraBold } from '@expo-google-fonts/sofia-sans-extra-condensed/800ExtraBold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Routes } from './src/nav';
import { AdviceScreen } from './src/screens/Advice';
import { Add, Exercises } from './src/screens/Exercises';
import { ExerciseScreen } from './src/screens/Exercise';
import { Done, History, Log, Progress } from './src/screens/Progress';
import { CreateExercise, EditWorkout, NewWorkout, WorkoutList } from './src/screens/Edit';
import { SettingsScreen } from './src/screens/Settings';
import { ActiveBar } from './src/screens/shared';
import { FoodScreen } from './src/screens/Food';
import { MonthScreen, Photos } from './src/screens/More';
import { HealthScreen } from './src/screens/Health';
import { useGoogle } from './src/google';
import { GoogleCover } from './src/screens/Google';
import { GymScreen } from './src/screens/Gym';
import { HomeGearScreen } from './src/screens/Home';
import { SplitScreen } from './src/screens/Split';
import { MobilityScreen, RoutineScreen } from './src/screens/Mobility';
import { CrewPage } from './src/screens/CrewPage';
import { FeedbackScreen, Inbox } from './src/screens/Feedback';
import { Rack } from './src/screens/Rack';
import { Ranks } from './src/screens/Ranks';
import { Scan } from './src/screens/Scan';
import { Prep } from './src/screens/Prep';
import { Today } from './src/screens/Today';
import { Workout } from './src/screens/Workout';
import { enableFreeze } from 'react-native-screens';
import { checkQuiet } from './src/actions';
import { LEGAL_V } from './src/data/legal';
import { startKeeping } from './src/keep';
import { asksPrivacy } from './src/lib/keep';
import { onTap, watchFights } from './src/lib/alerts';
import { afterRestore } from './src/restored';
import { BackupScreen, CannotRead } from './src/screens/Backup';
import { Bring } from './src/screens/Bring';
import { Friends, FriendScreen, Join, Recover } from './src/screens/Friends';
import { startOnline } from './src/online';
import { LegalCover, LegalScreen } from './src/screens/Legal';
import { SetUp, SetUpScreen } from './src/screens/SetUp';
import { Welcome } from './src/screens/Welcome';
import { UnitCheck } from './src/screens/WrongUnit';
import { useReminders } from './src/remind';
import { syncHealth } from './src/sync';
import { UpdatePopup, VERSION } from './src/UpdatePopup';
import { exampleHistory } from './src/seed';
import { flush, load, rawText, turnWeek, useApp } from './src/store';
import { PREVIEW } from './src/preview';
import { needsInstall, settle } from './src/install';
import { Install } from './src/screens/Install';
import { F, useTheme } from './src/theme';
import { Icon, type IconName } from './src/ui';

// Screens you cannot see stop redrawing.
enableFreeze(true);
const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<Routes>();
const TABS: [string, IconName, React.ComponentType][] = [['Today', 'today', Today], ['Exercises', 'list', Exercises], ['Food', 'food', FoodScreen], ['Progress', 'chart', Progress], ['Settings', 'gear', SettingsScreen]];

/** In a browser a tab is a link by default, and holding it on an iPhone opens that address outside the app. So it is only a button. */
const Plain = ({ href: _, ...p }: BottomTabBarButtonProps) => <PlatformPressable {...p} />;
function Tabs() {
  const t = useTheme(); const food = useApp((s) => s.showFood);
  return (
    <Tab.Navigator tabBar={(p) => <View><ActiveBar /><BottomTabBar {...p} /></View>} screenOptions={{ headerShown: false, tabBarButton: Plain, tabBarActiveTintColor: t.ink, tabBarInactiveTintColor: t.sub, tabBarLabelPosition: 'below-icon', tabBarLabelStyle: { fontFamily: F.s, fontSize: 13 }, tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line, ...(Platform.OS === 'web' ? { height: 64 } : {}) } }}>
      {TABS.filter(([n]) => food || n !== 'Food').map(([n, icon, C]) => <Tab.Screen key={n} name={n} component={C} options={{ tabBarIcon: ({ color, focused }) => <Icon name={icon} c={color as string} w={focused ? 3 : 2.2} /> }} />)}
    </Tab.Navigator>
  );
}
export default function App() {
  const ready = useApp((s) => s.ready); const t = useTheme();
  const [fonts, failed] = useFonts({ SofiaSans_400Regular, SofiaSans_600SemiBold, SofiaSans_800ExtraBold, SofiaSansExtraCondensed_800ExtraBold });
  const trouble = useApp((s) => s.trouble), fresh = useApp((s) => !s.setUp && !s.sessions.length && !s.active), agreed = useApp((s) => (s.agreed?.v ?? 0) >= LEGAL_V), [restored, setRestored] = useState(false), [policy, setPolicy] = useState(false), [wait, setWait] = useState(needsInstall);
  const start = () => load(PREVIEW ? () => exampleHistory() : undefined, VERSION).then(() => { if (afterRestore()) setRestored(true); });
  useEffect(() => { if (ready && agreed) { syncHealth(); void tally(VERSION); const a = startKeeping(), b = startOnline(); return () => { a(); b(); }; } }, [ready, agreed]);
  useEffect(() => {
    settle(); start(); if (asksPrivacy()) setPolicy(true);
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') flush(); else { checkQuiet(); turnWeek(); syncHealth(); void tally(VERSION); if (asksPrivacy()) setPolicy(true); } });
    const quiet = setInterval(() => checkQuiet(), 5000);
    return () => { sub.remove(); clearInterval(quiet); };
  }, []);
  useReminders();
  const google = useGoogle();
  // A tapped alert opens Friends or the feedback, also when the app was closed.
  const ref = useNavigationContainerRef<Routes>(), wants = React.useRef<'Friends' | 'Inbox' | null>(null), alerts = useApp((s) => !!s.online && s.online.alerts !== false && !s.example);
  const toFights = () => { const to = wants.current; if (to && ref.isReady()) { wants.current = null; ref.navigate(to); } };
  // Every screen shows weights, so after a change of unit they are all drawn again, at the same place. Not while Settings is still open.
  const unit = useApp((s) => Object.values(s.units).join()), [drawn, setDrawn] = useState(unit), back = React.useRef<NavigationState | undefined>(undefined), here = () => ref.getCurrentRoute()?.name as string | undefined;
  useEffect(() => { if (drawn !== unit && !(ref.isReady() && here() === 'Settings')) { back.current = ref.isReady() ? ref.getRootState() : undefined; setDrawn(unit); } }, [unit]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => onTap((to) => { wants.current = to; toFights(); }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) void watchFights(alerts); }, [ready, alerts]);
  if (!ready || !(fonts || failed)) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  if (trouble === 'read') return <SafeAreaProvider><StatusBar style="light" /><CannotRead onRetry={start} raw={rawText} /></SafeAreaProvider>;
  if (wait) return <SafeAreaProvider><StatusBar style="light" /><Install onSkip={() => setWait(false)} /></SafeAreaProvider>;
  if (!agreed || policy) return <SafeAreaProvider><StatusBar style={policy && !t.dark ? 'dark' : 'light'} />{policy ? <LegalCover doc="privacy" onClose={() => setPolicy(false)} /> : <Welcome restored={restored} />}</SafeAreaProvider>;
  // Before the app is set up, logging in may bring everything back, and then there is nothing to set up.
  if (fresh) return <SafeAreaProvider>{google ? <GoogleCover /> : <SetUp onDone={() => {}} />}</SafeAreaProvider>;
  const base = t.dark ? DarkTheme : DefaultTheme;
  return (
    <SafeAreaProvider>
      <NavigationContainer key={drawn} ref={ref} initialState={back.current} onStateChange={(s) => { if (drawn !== unit && here() !== 'Settings') { back.current = s; setDrawn(unit); } }} onReady={toFights} theme={{ ...base, colors: { ...base.colors, background: t.bg, card: t.bg } }} documentTitle={{ enabled: false }}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Tabs" component={Tabs} />
          <Stack.Screen name="Workout" component={Workout} options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="Done" component={Done} options={{ animation: 'fade' }} />
          <Stack.Screen name="Exercise" component={ExerciseScreen} />
          <Stack.Screen name="Edit" component={EditWorkout} />
          <Stack.Screen name="New" component={NewWorkout} />
          <Stack.Screen name="Create" component={CreateExercise} />
          <Stack.Screen name="Prep" component={Prep} />
          <Stack.Screen name="Mobility" component={MobilityScreen} />
          <Stack.Screen name="Routine" component={RoutineScreen} />
          <Stack.Screen name="Workouts" component={WorkoutList} />
          <Stack.Screen name="Health" component={HealthScreen} />
          <Stack.Screen name="SetUp" component={SetUpScreen} options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="Backup" component={BackupScreen} />
          <Stack.Screen name="Bring" component={Bring} />
          <Stack.Screen name="Friends" component={Friends} />
          <Stack.Screen name="Friend" component={FriendScreen} />
          <Stack.Screen name="Join" component={Join} />
          <Stack.Screen name="Recover" component={Recover} />
          <Stack.Screen name="Legal" component={LegalScreen} />
          <Stack.Screen name="Gym" component={GymScreen} />
          <Stack.Screen name="Home" component={HomeGearScreen} />
          <Stack.Screen name="Split" component={SplitScreen} />
          <Stack.Screen name="Rack" component={Rack} />
          <Stack.Screen name="Ranks" component={Ranks} />
          <Stack.Screen name="Advice" component={AdviceScreen} />
          <Stack.Screen name="Crew" component={CrewPage} />
          <Stack.Screen name="Feedback" component={FeedbackScreen} />
          <Stack.Screen name="Inbox" component={Inbox} />
          <Stack.Screen name="Numbers" component={Numbers} />
          <Stack.Screen name="Scan" component={Scan} options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="Month" component={MonthScreen} />
          <Stack.Screen name="Photos" component={Photos} />
          <Stack.Screen name="History" component={History} />
          <Stack.Screen name="Add" component={Add} />
          <Stack.Screen name="Log" component={Log} />
        </Stack.Navigator>
      </NavigationContainer>
      <UpdatePopup /><UnitCheck />{google && <GoogleCover />}
    </SafeAreaProvider>
  );
}
