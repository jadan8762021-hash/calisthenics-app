export type Unit = 'lb' | 'kg';

export interface Profile {
  id: string;
  display_name: string;
  bodyweight: number | null;
  unit: Unit;
  goals: string[];
  equipment: string[];
  experience: string;
}

export interface ScheduleSession {
  day: number; // 0 = Sunday ... 6 = Saturday (JS Date.getDay)
  title: string;
  focus: string;
  exerciseIds: string[];
  notes: string;
}

export interface Schedule {
  id?: string;
  user_id?: string;
  days: number[];
  focus: string;
  goal_emphasis: string;
  sessions: ScheduleSession[];
}

export interface WorkoutLog {
  id: string;
  user_id: string;
  exercise_id: string;
  exercise_name: string;
  reps: number | null;
  hold_seconds: number | null;
  setup: string | null;
  weight_used: number | null;
  effective_load: number | null;
  percent_bw: number | null;
  unit: string | null;
  created_at: string;
}

export interface ExerciseState {
  exercise_id: string;
  status: 'working' | 'mastered' | 'none';
}
