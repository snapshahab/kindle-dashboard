import * as webpush from 'web-push';

// Alerts are a nicety: a failed one is logged and never blocks the save it belongs to.
export async function announce(push, { to, only, title, body, tag }) {
  const list = (push.subs || []).filter((x) => (only ? x.sub.endpoint === only : x.role === to));
  await Promise.all(list.map(async ({ sub }) => {
    try {
      await webpush.sendNotification(sub, JSON.stringify({ title, body, tag }), {
        TTL: 86400, timeout: 6000, urgency: 'high',
        vapidDetails: { subject: 'https://my-kindle-dashboard.vercel.app', publicKey: push.pub, privateKey: push.priv },
      });
    } catch (e) { console.warn('alert not delivered', e.statusCode || e.message); }
  }));
}
