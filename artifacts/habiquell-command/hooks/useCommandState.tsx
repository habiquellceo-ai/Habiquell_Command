import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

export type Priority = 'P1' | 'P2' | 'P3';
export type Task = {
  id: string;
  title: string;
  priority: Priority;
  completed: boolean;
  scheduledTime?: string;
};
export type Goal = {
  id: string;
  title: string;
  completed: boolean;
  deadline?: string;
};
export type Plan = {
  date: string;
  mainGoal: string;
  notes: string;
  tasks: Task[];
  goals: Goal[];
};
export type FocusSession = {
  id: string;
  date: string;
  duration: number;
  startedAt: string;
};
export type Review = {
  date: string;
  reflection: string;
};
export type Settings = {
  name: string;
  theme: 'dark' | 'light';
  planningAlarmEnabled: boolean;
  workAlarmEnabled: boolean;
  planningTime: string;
  workTime: string;
  workDays: number[];
  notificationsEnabled: boolean;
};
export type ActiveFocus = {
  startedAt: number | null;
  elapsedBefore: number;
  status: 'running' | 'paused';
};
type CommandData = {
  plans: Plan[];
  focusSessions: FocusSession[];
  reviews: Review[];
  settings: Settings;
  activeFocus: ActiveFocus | null;
  workStartTimes: Record<string, string>;
};

const STORAGE_KEY = '@habiquell-command/v1';
const todayKey = () => {
  const value = new Date();
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, '0');
  const day = `${value.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const defaultSettings: Settings = {
  name: 'Abefe',
  theme: 'dark',
  planningAlarmEnabled: true,
  workAlarmEnabled: true,
  planningTime: '21:00',
  workTime: '08:30',
  workDays: [1, 2, 3, 4, 5, 6],
  notificationsEnabled: false,
};

const initialData: CommandData = {
  plans: [],
  focusSessions: [],
  reviews: [],
  settings: defaultSettings,
  activeFocus: null,
  workStartTimes: {},
};

type NotificationsModule = typeof import('expo-notifications');
let notificationsModule: NotificationsModule | null = null;

async function getNotifications() {
  if (Platform.OS === 'web') return null;
  if (!notificationsModule) {
    notificationsModule = await import('expo-notifications');
    notificationsModule.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  }
  return notificationsModule;
}

type CommandContextValue = CommandData & {
  ready: boolean;
  now: Date;
  todayPlan?: Plan;
  todayKey: string;
  todayFocusSeconds: number;
  completedToday: number;
  totalToday: number;
  disciplineScore: number;
  focusStreak: number;
  planningStreak: number;
  getActiveElapsed: () => number;
  savePlan: (plan: Omit<Plan, 'date'>) => Promise<void>;
  addTask: (title: string, priority: Priority, scheduledTime?: string) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addGoal: (title: string) => Promise<void>;
  toggleGoal: (id: string) => Promise<void>;
  startWork: () => Promise<void>;
  startFocus: () => Promise<void>;
  pauseFocus: () => Promise<void>;
  stopFocus: () => Promise<void>;
  saveReview: (reflection: string) => Promise<void>;
  updateSettings: (updates: Partial<Settings>) => Promise<void>;
  requestNotifications: () => Promise<boolean>;
  scheduleAlarms: () => Promise<void>;
};

const CommandContext = createContext<CommandContextValue | null>(null);

export function CommandProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<CommandData>(initialData);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<CommandData>;
          setData({
            ...initialData,
            ...parsed,
            settings: { ...defaultSettings, ...parsed.settings },
          });
        }
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => undefined);
    }
  }, [data, ready]);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const currentDay = todayKey();
  const todayPlan = data.plans.find((plan) => plan.date === currentDay);
  const completedToday = todayPlan?.tasks.filter((task) => task.completed).length ?? 0;
  const totalToday = todayPlan?.tasks.length ?? 0;
  const todayFocusSeconds = data.focusSessions
    .filter((session) => session.date === currentDay)
    .reduce((total, session) => total + session.duration, 0);
  const workStarted = Boolean(data.workStartTimes[currentDay]);
  const reviewDone = data.reviews.some((review) => review.date === currentDay);
  const planProgress = totalToday === 0 ? 0 : completedToday / totalToday;
  const disciplineScore = Math.round(
    (todayPlan ? 20 : 0) +
      planProgress * 30 +
      (workStarted ? 20 : 0) +
      (todayFocusSeconds > 0 ? 20 : 0) +
      (reviewDone ? 10 : 0),
  );

  const getActiveElapsed = () => {
    if (!data.activeFocus) return 0;
    const runningSeconds =
      data.activeFocus.status === 'running' && data.activeFocus.startedAt
        ? Math.floor((Date.now() - data.activeFocus.startedAt) / 1000)
        : 0;
    return data.activeFocus.elapsedBefore + runningSeconds;
  };

  const updateData = async (updater: (current: CommandData) => CommandData) => {
    setData((current) => updater(current));
    await Haptics.selectionAsync();
  };

  const savePlan = async (plan: Omit<Plan, 'date'>) => {
    await updateData((current) => {
      const nextPlan = { ...plan, date: currentDay };
      const existing = current.plans.some((item) => item.date === currentDay);
      return {
        ...current,
        plans: existing
          ? current.plans.map((item) => (item.date === currentDay ? nextPlan : item))
          : [...current.plans, nextPlan],
      };
    });
  };

  const addTask = async (title: string, priority: Priority, scheduledTime?: string) => {
    if (!title.trim()) return;
    await updateData((current) => {
      const plan = current.plans.find((item) => item.date === currentDay) ?? {
        date: currentDay,
        mainGoal: '',
        notes: '',
        tasks: [],
        goals: [],
      };
      const nextPlan = {
        ...plan,
        tasks: [...plan.tasks, { id: uid(), title: title.trim(), priority, completed: false, scheduledTime }],
      };
      return {
        ...current,
        plans: current.plans.some((item) => item.date === currentDay)
          ? current.plans.map((item) => (item.date === currentDay ? nextPlan : item))
          : [...current.plans, nextPlan],
      };
    });
  };

  const toggleTask = async (id: string) => {
    await updateData((current) => ({
      ...current,
      plans: current.plans.map((plan) =>
        plan.date === currentDay
          ? { ...plan, tasks: plan.tasks.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task)) }
          : plan,
      ),
    }));
  };

  const deleteTask = async (id: string) => {
    await updateData((current) => ({
      ...current,
      plans: current.plans.map((plan) =>
        plan.date === currentDay ? { ...plan, tasks: plan.tasks.filter((task) => task.id !== id) } : plan,
      ),
    }));
  };

  const addGoal = async (title: string) => {
    if (!title.trim()) return;
    await updateData((current) => {
      const plan = current.plans.find((item) => item.date === currentDay) ?? {
        date: currentDay,
        mainGoal: '',
        notes: '',
        tasks: [],
        goals: [],
      };
      const nextPlan = { ...plan, goals: [...plan.goals, { id: uid(), title: title.trim(), completed: false }] };
      return {
        ...current,
        plans: current.plans.some((item) => item.date === currentDay)
          ? current.plans.map((item) => (item.date === currentDay ? nextPlan : item))
          : [...current.plans, nextPlan],
      };
    });
  };

  const toggleGoal = async (id: string) => {
    await updateData((current) => ({
      ...current,
      plans: current.plans.map((plan) =>
        plan.date === currentDay
          ? { ...plan, goals: plan.goals.map((goal) => (goal.id === id ? { ...goal, completed: !goal.completed } : goal)) }
          : plan,
      ),
    }));
  };

  const startWork = async () => {
    if (data.workStartTimes[currentDay]) return;
    await updateData((current) => ({
      ...current,
      workStartTimes: { ...current.workStartTimes, [currentDay]: new Date().toISOString() },
    }));
  };

  const startFocus = async () => {
    await updateData((current) => {
      if (current.activeFocus?.status === 'running') return current;
      return {
        ...current,
        activeFocus: current.activeFocus
          ? { ...current.activeFocus, status: 'running', startedAt: Date.now() }
          : { status: 'running', startedAt: Date.now(), elapsedBefore: 0 },
      };
    });
  };

  const pauseFocus = async () => {
    await updateData((current) => {
      if (!current.activeFocus) return current;
      const runningSeconds =
        current.activeFocus.status === 'running' && current.activeFocus.startedAt
          ? Math.floor((Date.now() - current.activeFocus.startedAt) / 1000)
          : 0;
      return {
        ...current,
        activeFocus: {
          status: 'paused',
          startedAt: null,
          elapsedBefore: current.activeFocus.elapsedBefore + runningSeconds,
        },
      };
    });
  };

  const stopFocus = async () => {
    const duration = getActiveElapsed();
    await updateData((current) => ({
      ...current,
      activeFocus: null,
      focusSessions:
        duration > 0
          ? [...current.focusSessions, { id: uid(), date: currentDay, duration, startedAt: new Date().toISOString() }]
          : current.focusSessions,
    }));
  };

  const saveReview = async (reflection: string) => {
    await updateData((current) => ({
      ...current,
      reviews: [
        ...current.reviews.filter((review) => review.date !== currentDay),
        { date: currentDay, reflection: reflection.trim() },
      ],
    }));
  };

  const requestNotifications = async () => {
    const notifications = await getNotifications();
    if (!notifications) return false;
    const permission = await notifications.requestPermissionsAsync();
    const granted = permission.granted;
    if (granted) {
      await updateData((current) => ({ ...current, settings: { ...current.settings, notificationsEnabled: true } }));
    }
    return granted;
  };

  const scheduleAlarms = async () => {
    const notifications = await getNotifications();
    if (!notifications || !data.settings.notificationsEnabled) return;
    await notifications.cancelAllScheduledNotificationsAsync();
    const [planningHour, planningMinute] = data.settings.planningTime.split(':').map(Number);
    const [workHour, workMinute] = data.settings.workTime.split(':').map(Number);
    if (data.settings.planningAlarmEnabled) {
      await notifications.scheduleNotificationAsync({
        content: { title: 'Time to plan tomorrow.', body: 'Keep the promise you made to yourself.', sound: 'default' },
        trigger: { type: notifications.SchedulableTriggerInputTypes.DAILY, hour: planningHour, minute: planningMinute },
      });
    }
    if (data.settings.workAlarmEnabled) {
      await Promise.all(
        data.settings.workDays.map((weekday) =>
          notifications.scheduleNotificationAsync({
            content: { title: 'Good morning, Habiquell.', body: "Here's your plan for today.", sound: 'default' },
            trigger: {
              type: notifications.SchedulableTriggerInputTypes.WEEKLY,
              weekday,
              hour: workHour,
              minute: workMinute,
            },
          }),
        ),
      );
    }
  };

  const updateSettings = async (updates: Partial<Settings>) => {
    await updateData((current) => ({ ...current, settings: { ...current.settings, ...updates } }));
  };

  const streaks = useMemo(() => {
    let focus = 0;
    let planning = 0;
    const cursor = new Date();
    for (let index = 0; index < 365; index += 1) {
      const key = todayKeyForDate(cursor);
      const hasFocus = data.focusSessions.some((session) => session.date === key);
      const hasPlan = data.plans.some((plan) => plan.date === key);
      if (index === 0 && !hasFocus) {
        focus = 0;
      } else if (hasFocus) {
        focus += 1;
      } else break;
      if (index === 0 && !hasPlan) {
        planning = 0;
      } else if (hasPlan) {
        planning += 1;
      } else break;
      cursor.setDate(cursor.getDate() - 1);
    }
    return { focus, planning };
  }, [data.focusSessions, data.plans]);

  const value: CommandContextValue = {
    ...data,
    ready,
    now,
    todayPlan,
    todayKey: currentDay,
    todayFocusSeconds,
    completedToday,
    totalToday,
    disciplineScore,
    focusStreak: streaks.focus,
    planningStreak: streaks.planning,
    getActiveElapsed,
    savePlan,
    addTask,
    toggleTask,
    deleteTask,
    addGoal,
    toggleGoal,
    startWork,
    startFocus,
    pauseFocus,
    stopFocus,
    saveReview,
    updateSettings,
    requestNotifications,
    scheduleAlarms,
  };

  return <CommandContext.Provider value={value}>{children}</CommandContext.Provider>;
}

function todayKeyForDate(date: Date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function useCommandState() {
  const context = useContext(CommandContext);
  if (!context) throw new Error('useCommandState must be used inside CommandProvider');
  return context;
}