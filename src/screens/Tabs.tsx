import { Icon } from '../components/ui/Icon'
import { Screen, Upcoming } from './Screen'

export const Progress = () => (
  <Screen title="Progress" subtitle="Streaks, XP and analytics">
    <Upcoming icon={<Icon name="chart" size={32} />} title="Your progress" text="Streak calendar, XP levels, achievements and monthly recaps appear once you complete workouts." milestone={7} />
  </Screen>)
