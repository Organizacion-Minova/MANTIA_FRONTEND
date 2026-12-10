import Skeleton from "./Skeleton";

const SUMMARY_CARDS = Array.from({ length: 5 }, (_, index) => index);
const DETAIL_ROWS = Array.from({ length: 4 }, (_, index) => index);
const INSIGHT_ROWS = Array.from({ length: 3 }, (_, index) => index);
const GAS_CHARTS = Array.from({ length: 4 }, (_, index) => index);

function SkeletonLines({ count, className }) {
  return Array.from({ length: count }, (_, index) => (
    <Skeleton className={className} key={index} />
  ));
}

function SummaryCardSkeleton() {
  return (
    <article className="dashboard-skeleton__summary-card">
      <Skeleton className="dashboard-skeleton__summary-title" />
      <div className="dashboard-skeleton__summary-body">
        <Skeleton className="dashboard-skeleton__donut" />
        <div className="dashboard-skeleton__summary-lines">
          <SkeletonLines count={DETAIL_ROWS.length} className="dashboard-skeleton__summary-line" />
        </div>
      </div>
    </article>
  );
}

function InsightPanelSkeleton() {
  return (
    <div className="dashboard-skeleton__panel">
      <Skeleton className="dashboard-skeleton__panel-title" />
      <div className="dashboard-skeleton__insight-list">
        {INSIGHT_ROWS.map((row) => (
          <div className="dashboard-skeleton__insight-row" key={row}>
            <Skeleton className="dashboard-skeleton__icon" />
            <div className="dashboard-skeleton__insight-lines">
              <Skeleton className="dashboard-skeleton__insight-name" />
              <Skeleton className="dashboard-skeleton__insight-meta" />
              <Skeleton className="dashboard-skeleton__insight-detail" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LocationsPanelSkeleton() {
  return (
    <div className="dashboard-skeleton__panel dashboard-skeleton__locations">
      <Skeleton className="dashboard-skeleton__panel-title" />
      <div className="dashboard-skeleton__location-list">
        {INSIGHT_ROWS.map((row) => (
          <div className="dashboard-skeleton__location-row" key={row}>
            <Skeleton className="dashboard-skeleton__location-name" />
            <Skeleton className="dashboard-skeleton__location-total" />
            <Skeleton className="dashboard-skeleton__location-chip" />
            <Skeleton className="dashboard-skeleton__location-chip dashboard-skeleton__location-chip--short" />
          </div>
        ))}
      </div>
    </div>
  );
}

function GasesPanelSkeleton() {
  return (
    <div className="dashboard-skeleton__panel dashboard-skeleton__gases">
      <Skeleton className="dashboard-skeleton__panel-title" />
      <div className="dashboard-skeleton__gas-charts">
        {GAS_CHARTS.map((chart) => (
          <div className="dashboard-skeleton__gas-chart" key={chart}>
            <Skeleton className="dashboard-skeleton__gas-chart-title" />
            <Skeleton className="dashboard-skeleton__gas-chart-body" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SkeletonDashboard() {
  return (
    <div
      className="dashboard-skeleton"
      role="status"
      aria-label="Cargando información del panel"
    >
      <div className="dashboard-skeleton__content" aria-hidden="true">
        <section className="dashboard-summary-section">
          {SUMMARY_CARDS.map((card) => <SummaryCardSkeleton key={card} />)}
        </section>

        <section className="dashboard-insights-section">
          <InsightPanelSkeleton />
          <InsightPanelSkeleton />
        </section>

        <section className="dashboard-lookup-section">
          <LocationsPanelSkeleton />
          <GasesPanelSkeleton />
        </section>
      </div>
    </div>
  );
}