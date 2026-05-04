'use strict';
const AlertStrategy = require('./AlertStrategy');

/**
 * P1Strategy — HIGH severity alert handling.
 *
 * P1 incidents represent significant degradation affecting many users.
 * Actions: Alert on-call team, post in #incidents channel.
 */
class P1Strategy extends AlertStrategy {
  execute(workItem) {
    const msg = [
      `🟠 [P1 HIGH ALERT] ─────────────────────────────────────────`,
      `  Incident ID  : ${workItem.id}`,
      `  Component    : ${workItem.component_id}`,
      `  Title        : ${workItem.title}`,
      `  Status       : ${workItem.status}`,
      `  Signals      : ${workItem.signal_count}`,
      `  Triggered At : ${new Date(workItem.start_time).toISOString()}`,
      `  ACTION: NOTIFY ON-CALL | POST IN #INCIDENTS | START INVESTIGATION`,
      `────────────────────────────────────────────────────────────`,
    ].join('\n');

    console.warn(msg);

    // In production: Slack #incidents, OpsGenie moderate alert, email to team
    return {
      alertLevel: 'HIGH',
      channels: ['slack-incidents', 'opsgenie', 'email'],
      escalated: false,
    };
  }
}

module.exports = P1Strategy;
