let emitDocumentStatus = () => {};

function setDocumentStatusEmitter(fn) {
  emitDocumentStatus = typeof fn === 'function' ? fn : () => {};
}

function documentStatus(payload) {
  emitDocumentStatus(payload);
}

module.exports = {
  setDocumentStatusEmitter,
  documentStatus
};
