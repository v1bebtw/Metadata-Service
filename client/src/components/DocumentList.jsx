import DocumentCard from './DocumentCard.jsx';
import DocumentSearch from './DocumentSearch.jsx';

function DocumentList({
  visible,
  filterType,
  onFilterChange,
  onEdit,
  onDelete,
  onDownload,
  onShare,
  onLeave,
  selectedId,
  onSelect
}) {
  return (
    <div className="card list-card">
      <div className="toolbar">
        <h2>Каталог</h2>
        <DocumentSearch filterType={filterType} onFilterChange={onFilterChange} />
      </div>

      {visible.length === 0 ? (
        <p className="empty">Нет документов для выбранного фильтра.</p>
      ) : (
        <table className="docs-table">
          <colgroup>
            <col className="col-file" />
            <col className="col-type" />
            <col className="col-status" />
            <col className="col-size" />
            <col className="col-actions" />
          </colgroup>
          <thead>
            <tr>
              <th>Файл</th>
              <th>Тип</th>
              <th>Статус</th>
              <th>Размер</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((doc) => (
              <DocumentCard
                key={doc.id}
                doc={doc}
                selected={String(selectedId) === String(doc.id)}
                onSelect={onSelect}
                onEdit={onEdit}
                onDelete={onDelete}
                onDownload={onDownload}
                onShare={onShare}
                onLeave={onLeave}
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default DocumentList;
