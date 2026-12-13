import type { ScheduleSession } from './types';

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Template {
  title: string;
  focus: string;
  exerciseIds: string[];
  notes: string;
  hardStraightArm: boolean;
}

const IRON_CROSS: Template = {
  title: 'Iron Cross Pulley Session',
  focus: 'Straight-arm strength',
  exerciseIds: ['ring-support-rto', 'ic-5050-negatives', 'ic-5050-hold', 'ic-cw-pullouts', 'ring-flyes'],
  notes: 'Warm up with support holds. One main cross movement, then holds. Rest 60-150s between sets. Stop if elbows/biceps complain.',
  hardStraightArm: true,
};
const PULL: Template = {
  title: 'Rings Pull',
  focus: 'Pulling strength',
  exerciseIds: ['ring-pull-ups', 'ring-rows', 'false-grip', 'front-lever', 'skin-the-cat'],
  notes: 'Strict reps, full range. Finish with lever holds.',
  hardStraightArm: false,
};
const PUSH_HSPU: Template = {
  title: 'Rings Push + Handstand Push-Up',
  focus: 'Pushing + overhead',
  exerciseIds: ['ctw-handstand-hold', 'pike-push-ups', 'ring-dips', 'ring-push-ups', 'pseudo-planche-push-ups'],
  notes: 'Work your current HSPU ladder rung first while fresh, then ring pushing.',
  hardStraightArm: false,
};
const LEGS_CORE: Template = {
  title: 'Legs + Core',
  focus: 'Lower body and trunk',
  exerciseIds: ['pistol-squat', 'bulgarian-split-squat', 'nordic-curl', 'ring-l-sit', 'ring-rollouts'],
  notes: 'Controlled tempo. Core work at the end.',
  hardStraightArm: false,
};
const MUSCLE_UP: Template = {
  title: 'Muscle-Up + Balance Skills',
  focus: 'Skill and stability',
  exerciseIds: ['pulley-muscle-up', 'pulley-support-hold', 'pulley-l-sit', 'ring-muscle-up', 'back-lever'],
  notes: 'Pulley balance work: reduce counterweight in small steps.',
  hardStraightArm: false,
};
const LIGHT_CROSS: Template = {
  title: 'Iron Cross Technique (Light)',
  focus: 'Position practice',
  exerciseIds: ['ic-cw-hold', 'ic-cw-half-presses', 'ring-flyes', 'rto-plank'],
  notes: 'Light, submaximal position work only — this day sits close to a hard session, so keep loads easy.',
  hardStraightArm: false,
};

function templatesFor(goalEmphasis: string): Template[] {
  switch (goalEmphasis) {
    case 'iron-cross':
      return [IRON_CROSS, PUSH_HSPU, IRON_CROSS, PULL, LEGS_CORE, MUSCLE_UP, PUSH_HSPU];
    case 'handstand-push-up':
      return [PUSH_HSPU, PULL, PUSH_HSPU, LEGS_CORE, IRON_CROSS, MUSCLE_UP, PULL];
    default:
      return [PULL, PUSH_HSPU, LEGS_CORE, IRON_CROSS, MUSCLE_UP, PULL, PUSH_HSPU];
  }
}

/**
 * Generate a weekly schedule for the chosen days.
 * Hard straight-arm (Iron Cross) sessions are never placed on adjacent
 * days (including across the week boundary): if a second hard session
 * would land within 48h of another, it is downgraded to light technique.
 */
export function generateSchedule(days: number[], goalEmphasis: string): ScheduleSession[] {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  const templates = templatesFor(goalEmphasis);
  const hardDays: number[] = [];

  return sorted.map((day, i) => {
    let t = templates[i % templates.length];
    if (t.hardStraightArm) {
      const tooClose = hardDays.some((d) => {
        const diff = Math.min(Math.abs(day - d), 7 - Math.abs(day - d));
        return diff < 2; // same day or adjacent day = under 48h apart
      });
      if (tooClose) {
        t = LIGHT_CROSS;
      } else {
        hardDays.push(day);
      }
    }
    return { day, title: t.title, focus: t.focus, exerciseIds: t.exerciseIds, notes: t.notes };
  });
}
