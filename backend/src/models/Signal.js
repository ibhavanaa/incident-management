'use strict';
const { mongoose } = require('../config/mongoConfig');
const { v4: uuidv4 } = require('uuid');

const signalSchema = new mongoose.Schema(
  {
    signal_id: {
      type: String,
      default: uuidv4,
      unique: true,
      index: true,
    },
    component_id: {
      type: String,
      required: true,
      index: true,
    },
    work_item_id: {
      type: String, // UUID stored as string (FK to PostgreSQL WorkItem)
      index: true,
      default: null,
    },
    error_type: {
      type: String,
      required: true,
      enum: ['CRASH', 'TIMEOUT', 'MEMORY_LEAK', 'CONNECTION_ERROR', 'AUTH_FAILURE', 'DEGRADED', 'UNKNOWN'],
    },
    message: {
      type: String,
      required: true,
      maxlength: 1000,
    },
    severity: {
      type: String,
      enum: ['P0', 'P1', 'P2'],
      default: 'P2',
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    processed: {
      type: Boolean,
      default: false,
    },
    processing_error: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'signals',
  }
);

// Compound index for debounce queries
signalSchema.index({ component_id: 1, createdAt: -1 });
signalSchema.index({ work_item_id: 1 });

const Signal = mongoose.model('Signal', signalSchema);

module.exports = Signal;
