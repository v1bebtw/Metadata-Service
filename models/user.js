'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Document, {
        foreignKey: 'userId',
        as: 'documents'
      });
      User.hasMany(models.DocumentShare, {
        foreignKey: 'userId',
        as: 'shares'
      });
    }

    toSafeJSON() {
      return {
        id: this.id,
        email: this.email,
        displayName: this.displayName,
        role: this.role
      };
    }
  }

  User.init({
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false
    },
    role: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'user'
    },
    displayName: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Пользователь'
    },
    emailVerified: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    pendingEmail: {
      type: DataTypes.STRING,
      allowNull: true
    },
    verifyToken: {
      type: DataTypes.STRING,
      allowNull: true
    },
    verifyExpires: {
      type: DataTypes.DATE,
      allowNull: true
    },
    verifyPurpose: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'User'
  });

  return User;
};
