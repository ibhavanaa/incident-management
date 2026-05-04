'use strict';
const AlertStrategy = require('./AlertStrategy');

/**
 * P2Strategy — LOW / MODERATE severity alert handling.
 *
 * P2 incidents represent minor issues or known, non-critical degradations.
 * Actions: Log ticket, notify via Slack DM or low-priority channel.
 */
class P2Strategy extends AlertStrategy {
  execute(workItem) {
    const msg = [
      `🟡 [P2 LOW ALERT] · · · · · · · · · · · · · · · · · · · · ·`,
      `  Incident ID  : ${workItem.id}`,
      `  Component    : ${workItem.component_id}`,
      `  Title        : ${workItem.title}`,
      `  ACTION: LOG TICKET | MONITOR | ASYNC NOTIFY TEAM`,
      `· · · · · · · · · · · · · · · · · · · · · · · · · · · · ·`,
    ].join('\n');

    console.log(msg);

    // In production: Slack DM, JIRA ticket, low-priority email digest
    return {
      alertLevel: 'LOW',
      channels: ['slack-low-priority', 'jira'],
      escalated: false,
    };
  }
}

module.exports = P2Strategy;
