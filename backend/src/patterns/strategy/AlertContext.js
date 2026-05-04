'use strict';
const P0Strategy = require('./P0Strategy');
const P1Strategy = require('./P1Strategy');
const P2Strategy = require('./P2Strategy');

/**
 * AlertContext — Strategy Pattern Context
 *
 * Selects the correct alert strategy based on WorkItem severity
 * and delegates execution to that strategy.
 */
class AlertContext {
  constructor(severity) {
    this.strategy = AlertContext.selectStrategy(severity);
  }

  static selectStrategy(severity) {
    switch (severity) {
      case 'P0':
        return new P0Strategy();
      case 'P1':
        return new P1Strategy();
      case 'P2':
      default:
        return new P2Strategy();
    }
  }

  /**
   * Execute the selected alert strategy.
   * @param {object} workItem - WorkItem data
   * @returns {object} Alert metadata (level, channels, escalated)
   */
  executeAlert(workItem) {
    return this.strategy.execute(workItem);
  }
}

module.exports = AlertContext;
