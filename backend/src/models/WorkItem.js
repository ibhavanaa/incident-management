'use strict';
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/dbConfig');

const WorkItem = sequelize.define(
  'WorkItem',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    component_id: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: 'The system component that triggered this incident',
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED'),
      allowNull: false,
      defaultValue: 'OPEN',
    },
    severity: {
      type: DataTypes.ENUM('P0', 'P1', 'P2'),
      allowNull: false,
      defaultValue: 'P2',
    },
    signal_count: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
      comment: 'Number of signals linked to this work item',
    },
    start_time: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    end_time: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    mttr_seconds: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Mean Time To Resolve in seconds',
    },
    alert_sent: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  },
  {
    tableName: 'work_items',
    timestamps: true,
    indexes: [
      { fields: ['component_id'] },
      { fields: ['status'] },
      { fields: ['severity'] },
      { fields: ['start_time'] },
    ],
  }
);

module.exports = WorkItem;
