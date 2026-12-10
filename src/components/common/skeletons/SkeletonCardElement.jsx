import Skeleton from "./Skeleton";

const DETAIL_FIELDS = Array.from({ length: 8 }, (_, index) => index);
const COMPARISON_CARDS = Array.from({ length: 6 }, (_, index) => index);

function SkeletonWelcome() {
  return (
    <header className="bienvenida skeleton-card__welcome" aria-hidden="true">
      <Skeleton className="skeleton-card__title" />
      <Skeleton className="skeleton-card__description" />
    </header>
  );
}

function TechnicalSheetSkeleton() {
  return (
    <section className="cards skeleton-card__sheet" aria-hidden="true">
      <div className="table-responsive skeleton-card__paper">
        <div className="skeleton-card__document-heading">
          <Skeleton className="skeleton-card__logo" />
          <div className="skeleton-card__heading-lines">
            <Skeleton className="skeleton-card__heading-line" />
            <Skeleton className="skeleton-card__heading-line skeleton-card__heading-line--short" />
          </div>
          <Skeleton className="skeleton-card__code" />
        </div>
        <Skeleton className="skeleton-card__image" />
        <div className="skeleton-card__details">
          {DETAIL_FIELDS.map((field) => (
            <div className="skeleton-card__field" key={field}>
              <Skeleton className="skeleton-card__label" />
              <Skeleton className="skeleton-card__value" />
            </div>
          ))}
        </div>
        <Skeleton className="skeleton-card__label skeleton-card__description-label" />
        <Skeleton className="skeleton-card__description-body" />
      </div>
    </section>
  );
}

function GasComparisonSkeleton() {
  return (
    <>
      <section className="skeleton-card__filters" aria-hidden="true">
        <Skeleton className="skeleton-card__filter" />
        <Skeleton className="skeleton-card__filter" />
        <Skeleton className="skeleton-card__filter" />
      </section>
      <section className="skeleton-card__charts" aria-hidden="true">
        {COMPARISON_CARDS.map((card) => (
          <div className="skeleton-card__chart" key={card}>
            <Skeleton className="skeleton-card__chart-title" />
            <Skeleton className="skeleton-card__chart-body" />
          </div>
        ))}
      </section>
    </>
  );
}

export default function SkeletonCardElement({
  variant = "technical",
  label,
}) {
  const isComparison = variant === "comparison";

  return (
    <div
      className={`cards-grid skeleton-card${isComparison ? " skeleton-card--comparison" : ""}`}
      role="status"
      aria-label={label || (isComparison ? "Cargando comparación de gases" : "Cargando ficha técnica")}
    >
      <SkeletonWelcome />
      {isComparison ? <GasComparisonSkeleton /> : <TechnicalSheetSkeleton />}
    </div>
  );
}