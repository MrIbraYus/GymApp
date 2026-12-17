import { Icon } from '../components/ui/Icon'
import { Screen, Upcoming } from './Screen'

export const Workouts = () => (
  <Screen title="Workouts" subtitle="Routines, planner and player">
    <Upcoming icon={<Icon name="dumbbell" size={32} />} title="Workout planner" text="Create routines, schedule your week and train with the interactive workout player." milestone={4} />
  </Screen>)
export const Discover = () => (
  <Screen title="Discover" subtitle="Exercises and guides">
    <Upcoming icon={<Icon name="compass" size={32} />} title="Exercise library & guides" text="Search exercises with demonstrations, plus warm-up, recovery and safety guides." milestone={2} />
  </Screen>)
export const Progress = () => (
  <Screen title="Progress" subtitle="Streaks, XP and analytics">
    <Upcoming icon={<Icon name="chart" size={32} />} title="Your progress" text="Streak calendar, XP levels, achievements and monthly recaps appear once you complete workouts." milestone={7} />
  </Screen>)
