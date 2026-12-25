import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Doc } from './data/legal';
import type { Meal } from './food';
export type Routes = {
  Tabs: { screen?: string } | undefined; Workout: undefined; Exercise: { id: string }; Edit: { id: string }; New: undefined; Add: { id: string; swap?: number };
  Create: { id?: string }; Done: { id: string }; Log: { id: string }; History: undefined; Prep: { kind: 'warm' | 'mob' | 'move'; id: string }; Mobility: undefined; Routine: { id: string }; Month: undefined; Photos: undefined; Scan: { day: string; meal: Meal }; Workouts: undefined; Rack: undefined; Ranks: undefined; Advice: undefined; Crew: undefined; Feedback: undefined; Inbox: undefined; Numbers: undefined; Gym: undefined; Home: undefined; Split: undefined; Health: undefined; Backup: undefined; Bring: { split?: boolean } | undefined; Friends: undefined; Friend: { id: string; name: string }; Join: undefined; Recover: undefined; SetUp: undefined; Legal: { doc: Doc };
};
export type Nav = NativeStackNavigationProp<Routes>;
