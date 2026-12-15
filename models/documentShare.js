'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class DocumentShare extends Model {
    static associate(models) {
      DocumentShare.belongsTo(models.Document, {
        foreignKey: 'documentId',
        as: 'document'
      });
      DocumentShare.belongsTo(models.User, {
        foreignKey: 'userId',
        as: 'user'
      });
    }
  }

  DocumentShare.init({
    documentId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'DocumentShare'
  });

  return DocumentShare;
};
