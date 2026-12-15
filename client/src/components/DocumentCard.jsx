import { STATUS_LABEL, formatSize } from '../constants.js';
import DocumentActions from './DocumentActions.jsx';

const ACCESS_LABEL = {
  owner: '',
  admin: '',
  shared: 'доступ по ссылке'
};

function DocumentCard({
  doc,
  selected,
  onSelect,
  onEdit,
  onDelete,
  onDownload,
  onShare,
  onLeave
}) {
  const accessLabel = ACCESS_LABEL[doc.access] || '';

  return (
    <tr
      className={selected ? 'doc-row selected' : 'doc-row'}
      onClick={() => onSelect?.(doc)}
    >
      <td>
        <strong>{doc.fileName}</strong>
        {doc.author ? <span className="meta">{doc.author}</span> : null}
        {!doc.hasFile ? <span className="meta">файл ещё не прикреплён</span> : null}
        {accessLabel ? <span className="meta">{accessLabel}</span> : null}
      </td>
      <td>
        <span className={`badge badge-${doc.fileType}`}>{doc.fileType}</span>
      </td>
      <td>
        <span className={`status-pill status-${doc.status}`}>
          {STATUS_LABEL[doc.status] || doc.status}
        </span>
      </td>
      <td>{formatSize(doc.fileSizeBytes)}</td>
      <td onClick={(event) => event.stopPropagation()}>
        <DocumentActions
          doc={doc}
          onEdit={() => onEdit(doc)}
          onDelete={() => onDelete(doc.id)}
          onDownload={() => onDownload(doc)}
          onShare={() => onShare(doc)}
          onLeave={() => onLeave(doc.id)}
        />
      </td>
    </tr>
  );
}

export default DocumentCard;
