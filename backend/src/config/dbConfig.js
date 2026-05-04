'use strict';
require('dotenv').config();
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.PG_DB || 'ims_workitems',
  process.env.PG_USER || 'ims_user',
  process.env.PG_PASSWORD || 'ims_pass',
  {
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432', 10),
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 10,
      min: 2,
      acquire: 30000,
      idle: 10000,
    },
  }
);

async function connectPostgres() {
  try {
    await sequelize.authenticate();
    console.log('[PostgreSQL] Connection established successfully.');
    // Sync all models (create tables if they don't exist)
    await sequelize.sync({ alter: false });
    console.log('[PostgreSQL] Models synchronized.');
  } catch (err) {
    console.error('[PostgreSQL] Connection failed:', err.message);
    throw err;
  }
}

module.exports = { sequelize, connectPostgres };
