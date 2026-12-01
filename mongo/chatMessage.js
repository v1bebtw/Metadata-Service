const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  room: { type: String, required: true, index: true },
  email: { type: String, required: true },
  text: { type: String, required: true, maxlength: 500 }
}, {
  timestamps: true,
  collection: 'chat_messages'
});

const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);

function toClient(doc) {
  return {
    _id: String(doc._id),
    documentId: doc.room,
    email: doc.email,
    text: doc.text,
    at: (doc.createdAt || new Date()).toISOString()
  };
}

async function loadHistory(room) {
  const rows = await ChatMessage.find({ room }).sort({ createdAt: 1 }).limit(100);
  return rows.map(toClient);
}

module.exports = { ChatMessage, toClient, loadHistory };
