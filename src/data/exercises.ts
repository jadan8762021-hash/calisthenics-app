export type ExerciseKind = 'reps' | 'hold';
export type LoadMode = 'none' | 'counterweight' | 'iron-5050' | 'iron-counterweight' | 'iron-full';

export interface Exercise {
  id: string;
  name: string;
  group: string;
  kind: ExerciseKind;
  cues: string;
  target: string;
  scaling: string;
  loadMode: LoadMode;
}

type Row = [id: string, name: string, kind: ExerciseKind, cues: string, target: string, scaling: string, loadMode?: LoadMode];

function make(group: string, rows: Row[]): Exercise[] {
  return rows.map(([id, name, kind, cues, target, scaling, loadMode]) => ({
    id, name, group, kind, cues, target, scaling, loadMode: loadMode ?? 'none',
  }));
}

export const EXERCISES: Exercise[] = [
  ...make('Rings Pull', [
    ['ring-rows', 'Ring Rows', 'reps', 'Body in one straight line, pull rings to ribs, squeeze shoulder blades.', '3-4 x 8-15', 'Walk feet back or lower rings to make it harder; stand taller to make it easier.'],
    ['ring-pull-ups', 'Ring Pull-Ups', 'reps', 'Full hang, pull chin over rings, control the descent. Let rings rotate naturally.', '4-5 x 3-8', 'Use foot assistance or negatives if you cannot yet do strict reps.'],
    ['archer-pull-ups', 'Archer Pull-Ups', 'reps', 'One arm pulls, the other stays straight out to the side as an assist.', '3-4 x 3-6 / side', 'Reduce the straight-arm assist over time toward a one-arm progression.'],
    ['false-grip', 'False-Grip Hangs / Pull-Ups', 'hold', 'Wrist bent over the ring, knuckles toward you, forearm in contact with the ring.', '4 x 10-20s hang, then pull-ups', 'Start with hangs and foot-assisted pull-ups; tape wrists while adapting.'],
    ['ring-muscle-up', 'Ring Muscle-Up', 'reps', 'False grip, pull to sternum, throw chest over rings, press to support.', '4-6 x 1-4', 'Use pulley/band assistance or transition drills from a low ring height.'],
    ['skin-the-cat', 'Skin the Cat / German Hang', 'reps', 'Tuck, rotate backward through a full hang, return the same way. Move slowly.', '3 x 3-5 slow reps', 'Keep knees tucked and feet assisted until shoulders tolerate the stretch.'],
    ['front-lever', 'Front Lever Progression', 'hold', 'Straight arms, depress shoulders, body horizontal under the rings.', '5 x 5-10s', 'Tuck, then one leg out, then straddle, then full.'],
    ['back-lever', 'Back Lever Progression', 'hold', 'Straight arms, body horizontal facing down, glutes tight.', '5 x 5-10s', 'Tuck, then one leg out, then straddle, then full.'],
  ]),
  ...make('Rings Push', [
    ['ring-support-rto', 'Ring Support Hold (RTO)', 'hold', 'Support yourself with rings turned out, elbows locked, shoulders down.', '4 x 15-30s', 'Keep feet lightly down if needed; build to a steady 30s.'],
    ['ring-push-ups', 'Ring Push-Ups', 'reps', 'Body straight, lower chest between rings, press to lockout with turnout.', '3-4 x 6-12', 'Raise rings / stand taller to ease; lower rings or elevate feet to progress.'],
    ['ring-dips', 'Ring Dips', 'reps', 'Lower until shoulders are below elbows, press to a turned-out support.', '4 x 4-10', 'Foot-assist or use negatives; add weight only with clean lockouts.'],
    ['archer-push-ups', 'Archer Push-Ups', 'reps', 'One arm bends and presses, the other stays straight to the side.', '3 x 4-8 / side', 'Shift more weight onto the working arm over time.'],
    ['ring-flyes', 'Ring Flyes', 'reps', 'Slight elbow bend locked in, open arms wide, squeeze rings back together.', '3 x 6-10', 'Stand taller to ease; this is key Iron Cross accessory work.'],
    ['bulgarian-dips', 'Bulgarian Ring Dips', 'reps', 'Dip with rings wide and forearms near vertical, elbows tracking out.', '3-4 x 4-8', 'Narrow the rings to make it easier; wide position builds cross strength.'],
    ['pseudo-planche-push-ups', 'Pseudo-Planche Push-Ups', 'reps', 'Hands by hips, lean forward, press while keeping the lean.', '4 x 4-8', 'Lean further as you get stronger; elevate feet to progress.'],
  ]),
  ...make('Core', [
    ['ring-l-sit', 'Ring L-Sit / Tuck L-Sit', 'hold', 'Support hold, legs straight out front, toes pointed, no swinging.', '4 x 8-15s', 'Tuck first, then one leg, then full L-sit.'],
    ['ring-leg-raises', 'Ring Knee / Leg Raises', 'reps', 'Hang still, raise knees or straight legs without swinging.', '3 x 6-12', 'Bent knees first; slow negatives build control.'],
    ['ring-rollouts', 'Ring Rollouts', 'reps', 'From kneeling or standing, roll rings forward keeping hips extended.', '3 x 5-10', 'Shorten the rollout distance to scale; do not let the lower back sag.'],
    ['rto-plank', 'Rings-Turned-Out Plank', 'hold', 'Plank on rings, arms straight, rings turned out, body in one line.', '3 x 20-40s', 'Raise the rings to make it easier; lower them to progress.'],
  ]),
  ...make('Legs', [
    ['pistol-squat', 'Pistol Squat Progression', 'reps', 'Single-leg squat to full depth, heel down, other leg straight ahead.', '3-4 x 3-6 / side', 'Use a box, counterweight, or heel lift while building mobility.'],
    ['bulgarian-split-squat', 'Bulgarian Split Squats', 'reps', 'Rear foot elevated, torso tall, front knee tracks over toes.', '3 x 8-12 / side', 'Add dumbbells or slow the tempo to progress.'],
    ['nordic-curl', 'Nordic Curl Progression', 'reps', 'Kneeling, body straight from knees to head, lower slowly from the knees.', '3 x 3-6 negatives', 'Use band assistance or a partial range; progress range before reps.'],
  ]),
  ...make('Handstand Push-Up Ladder', [
    ['ctw-handstand-hold', '1. Chest-to-Wall Handstand Hold', 'hold', 'Chest and toes to wall, ribs down, push tall through shoulders.', '4 x 20-40s', 'Start with wall walks and shorter holds; only toes touching is the goal.'],
    ['pike-push-ups', '2. Pike Push-Ups', 'reps', 'Hips high, head travels forward and down between hands, press back up.', '4 x 5-10', 'Bend knees or reduce range to ease; slow negatives help.'],
    ['elevated-pike-push-ups', '3. Elevated Pike Push-Ups', 'reps', 'Feet on a box, hips stacked over shoulders, full range press.', '4 x 4-8', 'Raise the box height as you get stronger.'],
    ['wall-hspu-negatives', '4. Wall HSPU Negatives', 'reps', 'Kick up at the wall, lower slowly to headstand under control.', '5 x 1-3 (3-5s down)', 'Use a pad/abmat to shorten range, remove it over time.'],
    ['partial-wall-hspu', '5. Partial Wall HSPU', 'reps', 'Press from a raised head position (abmats/books) to lockout at the wall.', '4 x 2-5', 'Remove one layer of padding at a time.'],
    ['full-wall-hspu', '6. Full Wall HSPU', 'reps', 'Head to floor, press to full lockout, back or chest to wall.', '4-5 x 1-4', 'Add deficit (hands on parallettes/books) once reps are solid.'],
    ['freestanding-hspu', '7. Freestanding HSPU', 'reps', 'Balance with fingers, lower and press without wall support.', '5 x 1-3 attempts', 'Practice freestanding holds and wall reps in parallel; bail safely.'],
  ]),
  ...make('Pulley-Assisted Balance', [
    ['pulley-support-hold', 'Assisted Support Hold', 'hold', 'Pulley harness takes some weight while you hold a turned-out support.', '4 x 15-30s', 'Reduce counterweight as balance and stability improve.', 'counterweight'],
    ['pulley-l-sit', 'Assisted L-Sit', 'hold', 'Support + L-sit position with harness assistance for balance.', '4 x 8-15s', 'Tuck first; reduce counterweight gradually.', 'counterweight'],
    ['pulley-muscle-up', 'Assisted Muscle-Up', 'reps', 'Full transition and press with pulley assistance through the sticking point.', '4 x 2-5', 'Reduce counterweight until the transition is unassisted.', 'counterweight'],
    ['pulley-front-lever', 'Assisted Front Lever', 'hold', 'Straight-arm lever position with harness taking part of your weight.', '5 x 5-10s', 'Progress tuck to full while reducing counterweight.', 'counterweight'],
    ['pulley-dips', 'Assisted Ring Dips', 'reps', 'Deep, controlled dips to turned-out lockout with pulley help.', '4 x 5-10', 'Reduce counterweight; keep the same depth every rep.', 'counterweight'],
    ['pulley-pull-ups', 'Assisted Ring Pull-Ups', 'reps', 'Strict pull-ups with harness assistance, full hang to chin over rings.', '4 x 4-8', 'Reduce counterweight in small steps.', 'counterweight'],
  ]),
  ...make('Iron Cross', [
    ['ic-5050-hold', '50/50 Iron Cross Hold', 'hold', 'Straight locked elbows, arms toward horizontal at shoulder height, body vertical. Never drop into position.', '5 x 3-8s', 'Add belt weight in small steps; reduce arm angle before bending elbows.', 'iron-5050'],
    ['ic-5050-pullouts', '50/50 Cross Pullouts', 'reps', 'From the cross, press/pull back up to support with straight arms.', '4-5 x 1-4', 'Partial range first; add belt weight only with clean straight-arm form.', 'iron-5050'],
    ['ic-5050-negatives', '50/50 Cross Negatives', 'reps', 'Slow controlled descent from support into the cross, 3-5 seconds down.', '4 x 1-3', 'Stop the descent at the deepest angle you fully control.', 'iron-5050'],
    ['ic-5050-half-presses', '50/50 Half Presses', 'reps', 'Press out of the bottom half of the cross and return under control.', '4 x 2-4', 'Increase range before adding belt weight.', 'iron-5050'],
    ['ic-cw-hold', 'Counterweight Iron Cross Hold', 'hold', 'Side weights lift you; hold the true cross position with locked elbows.', '5 x 3-8s', 'Remove side weight in small steps (about 2.5-5 lb effective).', 'iron-counterweight'],
    ['ic-cw-pullouts', 'Counterweight Cross Pullouts', 'reps', 'Press from cross to support with counterweight assistance.', '4-5 x 1-4', 'Reduce counterweight only when every rep is straight-arm clean.', 'iron-counterweight'],
    ['ic-cw-negatives', 'Counterweight Cross Negatives', 'reps', 'Slow descent from support to cross with side-weight assistance.', '4 x 1-3', 'Control the full descent; no dropping or elbow bend.', 'iron-counterweight'],
    ['ic-cw-half-presses', 'Counterweight Half Presses', 'reps', 'Partial-range presses out of the cross with counterweight help.', '4 x 2-4', 'Grow the range, then reduce the side weight.', 'iron-counterweight'],
    ['ic-full-hold', 'Full Iron Cross Hold', 'hold', 'Unassisted: arms horizontal at shoulder height, elbows locked, body vertical.', 'Attempts: 1-3s holds', 'Only attempt when assisted work is near 95-100% bodyweight with clean form.', 'iron-full'],
  ]),
];

export const GROUPS: string[] = [...new Set(EXERCISES.map((e) => e.group))];

export function exerciseById(id: string): Exercise | undefined {
  return EXERCISES.find((e) => e.id === id);
}
