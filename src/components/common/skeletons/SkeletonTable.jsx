import Skeleton from "./Skeleton";

export default function SkeletonTable({
  header,
  columns = 6,
  rows = 7,
  label = "Cargando listado",
}) {
  const columnIndexes = Array.from({ length: columns }, (_, index) => index);
  const rowIndexes = Array.from({ length: rows }, (_, index) => index);

  return (
    <div className="list-grid">
      <header className="bienvenida">
        {header}
        <div className="skeleton-table__toolbar" aria-hidden="true">
          <Skeleton className="skeleton-table__search" />
          <div className="skeleton-table__filters">
            <Skeleton className="skeleton-table__filter" />
            <Skeleton className="skeleton-table__filter" />
          </div>
        </div>
      </header>

      <div
        className="table-responsive skeleton-table__responsive"
        role="status"
        aria-label={label}
      >
        <table className="table skeleton-table" aria-hidden="true">
          <thead>
            <tr>
              {columnIndexes.map((column) => (
                <th scope="col" key={column}>
                  <Skeleton className="skeleton-table__heading" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowIndexes.map((row) => (
              <tr key={row}>
                {columnIndexes.map((column) => (
                  <td key={column}>
                    <Skeleton
                      className={`skeleton-table__cell${column === columns - 1 ? " skeleton-table__cell--actions" : ""}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
