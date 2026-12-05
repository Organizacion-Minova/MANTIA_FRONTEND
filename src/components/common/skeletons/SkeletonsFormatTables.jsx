import Skeleton from "./Skeleton";

const GAS_COLUMNS = Array.from({ length: 10 }, (_, index) => index);
const DAILY_COLUMNS = Array.from({ length: 9 }, (_, index) => index);
const FORMAT_ROWS = Array.from({ length: 7 }, (_, index) => index);

export default function SkeletonsFormatTables({
  type = "gas",
  label,
}) {
  const isDailyUse = type === "daily";
  const columns = isDailyUse ? DAILY_COLUMNS : GAS_COLUMNS;

  return (
    <div
      className={`list-grid skeleton-format-table${isDailyUse ? " skeleton-format-table--daily" : ""}`}
      role="status"
      aria-label={label || (isDailyUse ? "Cargando formato de uso diario" : "Cargando formato de gases")}
    >
      <header className="bienvenida skeleton-format-table__welcome" aria-hidden="true">
        <Skeleton className="skeleton-format-table__title" />
        <Skeleton className="skeleton-format-table__subtitle" />
        <div className="skeleton-format-table__toolbar">
          <Skeleton className="skeleton-format-table__search" />
          <Skeleton className="skeleton-format-table__filter" />
        </div>
      </header>

      <div className="table-responsive skeleton-format-table__responsive" aria-hidden="true">
        <table className="form skeleton-format-table__table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>
                  <Skeleton className="skeleton-format-table__heading" />
                </th>
              ))}
            </tr>
            {!isDailyUse && (
              <tr>
                {columns.map((column) => (
                  <th key={column}>
                    <Skeleton className="skeleton-format-table__subheading" />
                  </th>
                ))}
              </tr>
            )}
          </thead>
          <tbody>
            {FORMAT_ROWS.map((row) => (
              <tr key={row}>
                {columns.map((column) => (
                  <td key={column}>
                    <Skeleton
                      className={`skeleton-format-table__cell${column === 0 ? " skeleton-format-table__cell--first" : ""}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="skeleton-format-table__signatures" aria-hidden="true">
        <Skeleton className="skeleton-format-table__signature" />
        <Skeleton className="skeleton-format-table__signature" />
      </div>
    </div>
  );
}