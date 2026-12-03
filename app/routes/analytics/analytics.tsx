import { redirect } from 'react-router';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
} from 'recharts';

import type { Route } from './+types/analytics';
import { requireUserFromContext } from '../../lib/auth.server';
import { analyticsPageQuery } from '../../lib/graphql/analytics.server';
import { UserRole } from '../../enums/user-role.enum';
import { CommentPeriodGranularity } from '../../enums/comment-period-granularity.enum';
import { paths } from '../../lib/paths';
import { Card } from '../../components/Card';
import { PageHeader } from '../../components/PageHeader';

// Colors live in app.css as --color-chart-* tokens (light + validated dark values), so the charts
// follow the theme without JS. Sequential blue for magnitude, blue/red as the diverging pair,
// green/muted-gray for the binary online state.
const SEQUENTIAL_BLUE = 'var(--color-chart-blue)';
const DIVERGING_BLUE = 'var(--color-chart-blue)';
const DIVERGING_RED = 'var(--color-chart-red)';
const STATUS_GOOD = 'var(--color-chart-good)';
const MUTED = 'var(--color-chart-muted)';
const GRID_COLOR = 'var(--color-chart-grid)';
const AXIS_COLOR = 'var(--color-chart-axis)';
const RATING_RAMP: Record<number, string> = {
  1: 'var(--color-chart-ramp-1)',
  2: 'var(--color-chart-ramp-2)',
  3: 'var(--color-chart-ramp-3)',
  4: 'var(--color-chart-ramp-4)',
  5: 'var(--color-chart-ramp-5)',
};

// Recharts' default tooltip / legend are white boxes; style them with the surface tokens.
const tooltipProps = {
  contentStyle: {
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 12,
    fontSize: 12,
  },
  labelStyle: { color: 'var(--color-foreground)' },
  itemStyle: { color: 'var(--color-foreground-body)' },
  cursor: { fill: 'var(--color-surface-muted)', opacity: 0.5 },
} as const;

const axisTickStyle = { fontSize: 12, fill: MUTED };

export async function loader({ request, context }: Route.LoaderArgs) {
  const { token, user } = await requireUserFromContext(request, context);
  if (user.role !== UserRole.Admin) {
    throw redirect(paths.posts());
  }

  const {
    analyticsDashboard: dashboard,
    commentsPerPost,
    commentsPerUser,
    commentsPerPeriod: commentsPerDay,
    commentRatingDistribution: ratingDistribution,
  } = await analyticsPageQuery(token, CommentPeriodGranularity.Day);

  return { dashboard, commentsPerPost, commentsPerUser, commentsPerDay, ratingDistribution };
}

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="p-card">
      <p className="text-xs font-semibold tracking-wide text-foreground-faint uppercase">{label}</p>
      <p className="mt-1 text-3xl font-black text-foreground">{value}</p>
    </Card>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card className="p-card">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-foreground-faint">{description}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function Analytics({ loaderData }: Route.ComponentProps) {
  const { dashboard, commentsPerPost, commentsPerUser, commentsPerDay, ratingDistribution } = loaderData;

  let totalUsers = 0;
  let onlineNow = 0;
  for (const row of dashboard.roleBreakdown) {
    totalUsers += row.online + row.offline;
    onlineNow += row.online;
  }

  const userGrowthData = dashboard.userGrowth.map((point) => ({ ...point, label: formatDate(point.date) }));
  const velocityData = dashboard.commentVelocity.map((point) => ({ ...point, label: formatDate(point.date) }));
  const commentsPerDayData = commentsPerDay
    .slice()
    .reverse()
    .map((point) => ({ ...point, label: formatDate(point.period) }));

  return (
    <div className="flex flex-col gap-section">
      <PageHeader
        title="Analytics"
        description="Admin-only dashboard — user growth, engagement, and comment sentiment."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Total users" value={totalUsers} />
        <StatTile label="Online now" value={onlineNow} />
        <StatTile label="Top-rated posts tracked" value={dashboard.topRatedPosts.length} />
      </div>

      <div className="grid gap-section lg:grid-cols-2">
        <Section title="User growth" description="New signups over time">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={userGrowthData}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="label" tick={axisTickStyle} stroke={AXIS_COLOR} />
              <YAxis tick={axisTickStyle} stroke={AXIS_COLOR} allowDecimals={false} />
              <Tooltip {...tooltipProps} />
              <Line
                type="monotone"
                dataKey="count"
                name="Signups"
                stroke={SEQUENTIAL_BLUE}
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Section>

        <Section title="Role & presence" description="Users per role, online vs offline">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dashboard.roleBreakdown}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="role" tick={axisTickStyle} stroke={AXIS_COLOR} />
              <YAxis tick={axisTickStyle} stroke={AXIS_COLOR} allowDecimals={false} />
              <Tooltip {...tooltipProps} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--color-foreground-muted)' }} />
              <Bar dataKey="online" name="Online" fill={STATUS_GOOD} radius={[4, 4, 0, 0]} />
              <Bar dataKey="offline" name="Offline" fill={MUTED} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Section>

        <Section title="Top cities" description="Where users are located">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dashboard.topCities} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid stroke={GRID_COLOR} horizontal={false} />
              <XAxis type="number" tick={axisTickStyle} stroke={AXIS_COLOR} allowDecimals={false} />
              <YAxis type="category" dataKey="term" tick={axisTickStyle} stroke={AXIS_COLOR} width={110} />
              <Tooltip {...tooltipProps} />
              <Bar dataKey="count" name="Users" fill={SEQUENTIAL_BLUE} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-2 text-xs text-foreground-faint">
            Map view not available — showing user counts per city. Full location list below.
          </p>
          <div className="mt-3 max-h-48 overflow-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-foreground-faint">
                  <th className="pb-1 font-semibold">Geohash</th>
                  <th className="pb-1 font-semibold">Lat</th>
                  <th className="pb-1 font-semibold">Lon</th>
                  <th className="pb-1 font-semibold">Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {dashboard.geoClusters.map((cluster) => (
                  <tr key={cluster.geohash}>
                    <td className="py-1 text-foreground-muted">{cluster.geohash}</td>
                    <td className="py-1 text-foreground-muted">{cluster.latitude.toFixed(2)}</td>
                    <td className="py-1 text-foreground-muted">{cluster.longitude.toFixed(2)}</td>
                    <td className="py-1 text-foreground-muted">{cluster.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="Rating distribution" description="How comments are rated, 1-5 stars">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={ratingDistribution}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="rating" tick={axisTickStyle} stroke={AXIS_COLOR} />
              <YAxis tick={axisTickStyle} stroke={AXIS_COLOR} allowDecimals={false} />
              <Tooltip {...tooltipProps} />
              <Bar dataKey="count" name="Comments" radius={[4, 4, 0, 0]}>
                {ratingDistribution.map((entry) => (
                  <Cell key={entry.rating} fill={RATING_RAMP[entry.rating] ?? SEQUENTIAL_BLUE} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Section>

        <Section title="Comments per day" description="Comment volume over time">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={commentsPerDayData}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="label" tick={axisTickStyle} stroke={AXIS_COLOR} />
              <YAxis tick={axisTickStyle} stroke={AXIS_COLOR} allowDecimals={false} />
              <Tooltip {...tooltipProps} />
              <Line
                type="monotone"
                dataKey="count"
                name="Comments"
                stroke={SEQUENTIAL_BLUE}
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Section>

        <Section title="Comment velocity" description="Day-over-day change in comment count">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={velocityData}>
              <CartesianGrid stroke={GRID_COLOR} vertical={false} />
              <XAxis dataKey="label" tick={axisTickStyle} stroke={AXIS_COLOR} />
              <YAxis tick={axisTickStyle} stroke={AXIS_COLOR} allowDecimals={false} />
              <Tooltip {...tooltipProps} />
              <ReferenceLine y={0} stroke={AXIS_COLOR} />
              <Bar dataKey="dailyChange" name="Change vs. prior day" radius={[4, 4, 4, 4]}>
                {velocityData.map((entry) => (
                  <Cell key={entry.date} fill={(entry.dailyChange ?? 0) >= 0 ? DIVERGING_BLUE : DIVERGING_RED} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Section>
      </div>

      <div className="grid gap-section lg:grid-cols-2">
        <Section title="Top-rated posts" description="Highest average rating, min. one comment">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-foreground-faint">
                  <th className="pb-2 font-semibold">Post</th>
                  <th className="pb-2 text-right font-semibold">Avg rating</th>
                  <th className="pb-2 text-right font-semibold">Ratings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {dashboard.topRatedPosts.map((post) => (
                  <tr key={post.postId}>
                    <td className="max-w-64 truncate py-2 text-foreground-body">{post.postTitle}</td>
                    <td className="py-2 text-right text-foreground-muted">{post.averageRating.toFixed(1)} ★</td>
                    <td className="py-2 text-right text-foreground-muted">{post.ratingCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="Most-commented posts" description="Comment count leaderboard">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-foreground-faint">
                  <th className="pb-2 font-semibold">Post</th>
                  <th className="pb-2 text-right font-semibold">Comments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {commentsPerPost.slice(0, 10).map((row) => (
                  <tr key={row.postId}>
                    <td className="max-w-80 truncate py-2 text-foreground-body">{row.postTitle}</td>
                    <td className="py-2 text-right text-foreground-muted">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="Most active commenters" description="Comment count per user">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-foreground-faint">
                  <th className="pb-2 font-semibold">User</th>
                  <th className="pb-2 text-right font-semibold">Comments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {commentsPerUser.slice(0, 10).map((row) => (
                  <tr key={row.userId}>
                    <td className="py-2 text-foreground-body">{row.userName}</td>
                    <td className="py-2 text-right text-foreground-muted">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="Commenter sentiment" description="Positive (rating ≥4) vs. critical (rating ≤2) per user">
          <div className="flex flex-col gap-2">
            {dashboard.commenterSentiment.slice(0, 10).map((row) => {
              const total = row.positiveCount + row.criticalCount || 1;
              const positivePct = (row.positiveCount / total) * 100;
              const criticalPct = (row.criticalCount / total) * 100;

              return (
                <div key={row.userId}>
                  <div className="mb-0.5 flex justify-between text-xs text-foreground-subtle">
                    <span>{row.userName}</span>
                    <span>
                      {row.positiveCount} positive / {row.criticalCount} critical
                    </span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-surface-muted">
                    <div style={{ width: `${criticalPct}%`, backgroundColor: DIVERGING_RED }} />
                    <div style={{ width: `${positivePct}%`, backgroundColor: DIVERGING_BLUE }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      </div>

      <Section
        title="Significant terms in negative comments"
        description="Words that show up disproportionately in low-rated (≤2 star) comments"
      >
        {dashboard.negativeCommentTerms.length === 0 ? (
          <p className="text-sm text-foreground-faint">
            Not enough low-rated comments yet to surface significant terms.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-foreground-faint">
                  <th className="pb-2 font-semibold">Term</th>
                  <th className="pb-2 text-right font-semibold">Score</th>
                  <th className="pb-2 text-right font-semibold">Occurrences</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {dashboard.negativeCommentTerms.map((row) => (
                  <tr key={row.term}>
                    <td className="py-2 text-foreground-body">{row.term}</td>
                    <td className="py-2 text-right text-foreground-muted">{row.score.toFixed(2)}</td>
                    <td className="py-2 text-right text-foreground-muted">{row.docCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
