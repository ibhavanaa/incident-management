'use strict';

/**
 * Abstract base AlertStrategy interface.
 * All concrete strategies must implement execute().
 */
class AlertStrategy {
  /**
   * @param {object} workItem - The WorkItem that triggered the alert
   */
  execute(workItem) {
    throw new Error('AlertStrategy.execute() must be implemented by subclass');
  }
}

module.exports = AlertStrategy;
