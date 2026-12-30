import WelcomeSection from '../components/dashboard/WelcomeSection.jsx';
import StatsCard from '../components/dashboard/StatsCard.jsx';
import RecommendedProjects from '../components/dashboard/RecommendedProjects.jsx';
import ActiveProjects from '../components/dashboard/ActiveProjects.jsx';
import UpcomingDeadlines from '../components/dashboard/UpcomingDeadlines.jsx';
import RecentActivity from '../components/dashboard/RecentActivity.jsx';
import {
  DASHBOARD_STATS,
  RECOMMENDED_PROJECTS,
  ACTIVE_PROJECTS,
  UPCOMING_DEADLINES,
  RECENT_ACTIVITY,
} from '../data/mockDashboardData.js';

export default function Dashboard() {
  return (
    <div className="space-y-6">
      <WelcomeSection />

      {/* Summary metrics */}
      <section
        aria-label="Dashboard statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {DASHBOARD_STATS.map((stat) => (
          <StatsCard
            key={stat.id}
            icon={stat.icon}
            label={stat.label}
            value={stat.value}
            helper={stat.helper}
            tone={stat.tone}
          />
        ))}
      </section>

      {/* Recommended projects */}
      <RecommendedProjects projects={RECOMMENDED_PROJECTS} />

      {/* Active projects + right column (deadlines & activity) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ActiveProjects projects={ACTIVE_PROJECTS} />
        </div>
        <div className="space-y-6 lg:col-span-5">
          <UpcomingDeadlines deadlines={UPCOMING_DEADLINES} />
          <RecentActivity activities={RECENT_ACTIVITY} />
        </div>
      </div>
    </div>
  );
}
