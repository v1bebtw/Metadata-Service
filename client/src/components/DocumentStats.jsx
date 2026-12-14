function DocumentStats({ stats }) {
  return (
    <div className="stats">
      <article className="stat-total">
        <small>Всего</small>
        <strong>{stats.total}</strong>
      </article>
      <article className="stat-pdf">
        <small>PDF</small>
        <strong>{stats.pdf}</strong>
      </article>
      <article className="stat-docx">
        <small>DOCX</small>
        <strong>{stats.docx}</strong>
      </article>
      <article className="stat-image">
        <small>IMAGE</small>
        <strong>{stats.image}</strong>
      </article>
    </div>
  );
}

export default DocumentStats;
