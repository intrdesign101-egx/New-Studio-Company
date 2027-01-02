interface TableProps<T> {
  caption: string;
  columns: ReadonlyArray<{ key: string; header: string; cell: (row: T) => React.ReactNode }>;
  rows: ReadonlyArray<T>;
  rowKey: (row: T) => string;
}

export function Table<T>({ caption, columns, rows, rowKey }: TableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-neo-200">
            {columns.map((column) => (
              <th key={column.key} scope="col" className="px-3 py-2 text-start font-medium">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-neo-100">
              {columns.map((column) => (
                <td key={column.key} className="px-3 py-2 text-start">
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
