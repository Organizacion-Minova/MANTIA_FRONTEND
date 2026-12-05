import { PageWelcome } from "../../components/common/welcome";
import useDashboard from "../../hooks/useDashboard";
import DashboardSummarySection from "../../components/dashboard/DashboardSummarySection";
import DashboardInsightsSection from "../../components/dashboard/DashboardInsightsSection";
import DashboardLookupSection from "../../components/dashboard/DashboardLookupSection";
import SkeletonDashboard from "../../components/common/skeletons/SkeletonDashboard";

export default function Dashboard() {
  const { data, meta, loading, error, reload } = useDashboard();

  const welcome = (
    <PageWelcome
      titulo="Panel de control"
      descripcion="Monitorea las principales actividades"
      mostrarHistorial={true}
    />
  );

  if (loading) {
    return (
      <div className="dashboard-grid">
        {welcome}
        <SkeletonDashboard />
      </div>
    );
  }

  if (error) {
    const sessionExpired = error.response?.status === 401;

    return (
      <div className="dashboard-state" role="alert">
        <p>
          {sessionExpired
            ? "Tu sesión expiró. Inicia sesión de nuevo."
            : "No se pudo cargar el dashboard."}
        </p>
        {!sessionExpired && (
          <button type="button" className="dashboard-state__retry" onClick={reload}>
            Reintentar
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="dashboard-grid">
      {welcome}
   
      <DashboardSummarySection data={data} sections={meta.sections} />
      <DashboardInsightsSection data={data} sections={meta.sections} />
      <DashboardLookupSection data={data} sections={meta.sections} />
    </div>
  );
}
