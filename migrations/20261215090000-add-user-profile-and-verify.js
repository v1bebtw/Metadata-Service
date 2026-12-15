'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Users', 'displayName', {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn('Users', 'emailVerified', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false
    });
    await queryInterface.addColumn('Users', 'pendingEmail', {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn('Users', 'verifyToken', {
      type: Sequelize.STRING,
      allowNull: true
    });
    await queryInterface.addColumn('Users', 'verifyExpires', {
      type: Sequelize.DATE,
      allowNull: true
    });
    await queryInterface.addColumn('Users', 'verifyPurpose', {
      type: Sequelize.STRING,
      allowNull: true
    });

    await queryInterface.sequelize.query(`
      UPDATE "Users"
      SET "displayName" = split_part(email, '@', 1),
          "emailVerified" = true
      WHERE "displayName" IS NULL;
    `);

    await queryInterface.changeColumn('Users', 'displayName', {
      type: Sequelize.STRING,
      allowNull: false
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Users', 'verifyPurpose');
    await queryInterface.removeColumn('Users', 'verifyExpires');
    await queryInterface.removeColumn('Users', 'verifyToken');
    await queryInterface.removeColumn('Users', 'pendingEmail');
    await queryInterface.removeColumn('Users', 'emailVerified');
    await queryInterface.removeColumn('Users', 'displayName');
  }
};
