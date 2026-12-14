import { STATUS_LABEL, formatSize } from '../constants.js';
import DocumentActions from './DocumentActions.jsx';

function DocumentCard({ doc, selected, onSelect, onEdit, onDelete }) {
  return (
    <tr
      className={selected ? 'doc-row selected' : 'doc-row'}
      onClick={() => onSelect?.(doc)}
    >
      <td>
        <strong>{doc.fileName}</strong>
        {doc.author ? <span className="meta">{doc.author}</span> : null}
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
          onEdit={() => onEdit(doc)}
          onDelete={() => onDelete(doc.id)}
        />
      </td>
    </tr>
  );
}

export default DocumentCard;
