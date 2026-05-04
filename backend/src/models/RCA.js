'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/dbConfig');
const WorkItem = require('./WorkItem');

const RCA = sequelize.define(
  'RCA',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    work_item_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: WorkItem,
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    root_cause: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: { notEmpty: { msg: 'root_cause cannot be empty' } },
    },
    fix_applied: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: { notEmpty: { msg: 'fix_applied cannot be empty' } },
    },
    prevention_steps: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: { notEmpty: { msg: 'prevention_steps cannot be empty' } },
    },
    incident_start: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    incident_end: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    authored_by: {
      type: DataTypes.STRING(100),
      defaultValue: 'system',
    },
  },
  {
    tableName: 'rcas',
    timestamps: true,
  }
);

// Associations
WorkItem.hasOne(RCA, { foreignKey: 'work_item_id', as: 'rca' });
RCA.belongsTo(WorkItem, { foreignKey: 'work_item_id', as: 'workItem' });

module.exports = RCA;
