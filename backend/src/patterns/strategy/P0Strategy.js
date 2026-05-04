'use strict';
const AlertStrategy = require('./AlertStrategy');

/**
 * P0Strategy — CRITICAL severity alert handling.
 *
 * P0 incidents represent complete outages or data-loss scenarios.
 * Actions: Immediate critical alert, page on-call, broadcast to all channels.
 */
class P0Strategy extends AlertStrategy {
  execute(workItem) {
    const msg = [
      `🔴 [P0 CRITICAL ALERT] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      `  Incident ID  : ${workItem.id}`,
      `  Component    : ${workItem.component_id}`,
      `  Title        : ${workItem.title}`,
      `  Status       : ${workItem.status}`,
      `  Signals      : ${workItem.signal_count}`,
      `  Triggered At : ${new Date(workItem.start_time).toISOString()}`,
      `  ACTION: PAGE ON-CALL IMMEDIATELY | OPEN WAR ROOM | NOTIFY STAKEHOLDERS`,
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
    ].join('\n');

    console.error(msg);

    // In production: PagerDuty API, OpsGenie, Slack #incidents-p0, SMS broadcast
    return {
      alertLevel: 'CRITICAL',
      channels: ['pagerduty', 'slack-p0', 'sms', 'email'],
      escalated: true,
    };
  }
}

module.exports = P0Strategy;
