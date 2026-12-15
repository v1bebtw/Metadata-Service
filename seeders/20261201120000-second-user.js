'use strict';

const bcrypt = require('bcrypt');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const [existing] = await queryInterface.sequelize.query(
      `SELECT id FROM "Users" WHERE email = 'user2@metadata.local' LIMIT 1;`
    );
    if (existing.length) return;

    const passwordHash = await bcrypt.hash('user123', 10);
    await queryInterface.bulkInsert('Users', [{
      email: 'user2@metadata.local',
      passwordHash,
      role: 'user',
      displayName: 'Второй пользователь',
      emailVerified: true,
      createdAt: now,
      updatedAt: now
    }]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('Users', {
      email: 'user2@metadata.local'
    });
  }
};
