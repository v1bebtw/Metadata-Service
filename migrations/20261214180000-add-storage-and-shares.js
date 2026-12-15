'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Documents', 'storageKey', {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn('Documents', 'mimeType', {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn('Documents', 'shareToken', {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true
    });

    await queryInterface.createTable('DocumentShares', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      documentId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Documents', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    await queryInterface.addIndex('DocumentShares', ['documentId', 'userId'], {
      unique: true,
      name: 'document_shares_document_user_unique'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('DocumentShares');
    await queryInterface.removeColumn('Documents', 'shareToken');
    await queryInterface.removeColumn('Documents', 'mimeType');
    await queryInterface.removeColumn('Documents', 'storageKey');
  }
};
