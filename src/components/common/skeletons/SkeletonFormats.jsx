import Skeleton from "./Skeleton";

const FORMAT_FIELDS = Array.from({ length: 6 }, (_, index) => index);
const FORMAT_QUESTIONS = Array.from({ length: 6 }, (_, index) => index);
const RESPONSE_CELLS = Array.from({ length: 4 }, (_, index) => index);

export default function SkeletonFormats({ label = "Cargando formato de inspección" }) {
  return (
    <div className="list-grid skeleton-format" role="status" aria-label={label}>
      <header className="bienvenida skeleton-format__welcome" aria-hidden="true">
        <Skeleton className="skeleton-format__title" />
        <Skeleton className="skeleton-format__subtitle" />
      </header>

      <div className="table-responsive skeleton-format__paper" aria-hidden="true">
        <div className="skeleton-format__document-heading">
          <Skeleton className="skeleton-format__logo" />
          <div className="skeleton-format__heading-lines">
            <Skeleton className="skeleton-format__heading-line" />
            <Skeleton className="skeleton-format__heading-line skeleton-format__heading-line--short" />
          </div>
          <Skeleton className="skeleton-format__code" />
        </div>

        <div className="skeleton-format__metadata">
          {FORMAT_FIELDS.map((field) => (
            <div className="skeleton-format__metadata-field" key={field}>
              <Skeleton className="skeleton-format__field-label" />
              <Skeleton className="skeleton-format__field-value" />
            </div>
          ))}
        </div>

        {[0, 1].map((section) => (
          <section className="skeleton-format__section" key={section}>
            <Skeleton className="skeleton-format__section-title" />
            <div className="skeleton-format__table">
              <div className="skeleton-format__row skeleton-format__row--heading">
                <Skeleton className="skeleton-format__cell" />
                <Skeleton className="skeleton-format__cell" />
                {RESPONSE_CELLS.map((cell) => (
                  <Skeleton className="skeleton-format__cell" key={cell} />
                ))}
              </div>
              {FORMAT_QUESTIONS.map((question) => (
                <div className="skeleton-format__row" key={question}>
                  <Skeleton className="skeleton-format__cell skeleton-format__cell--number" />
                  <Skeleton className="skeleton-format__cell skeleton-format__cell--question" />
                  {RESPONSE_CELLS.map((cell) => (
                    <Skeleton className="skeleton-format__cell skeleton-format__cell--response" key={cell} />
                  ))}
                </div>
              ))}
            </div>
          </section>
        ))}

        <Skeleton className="skeleton-format__observations" />
      </div>
    </div>
  );
}