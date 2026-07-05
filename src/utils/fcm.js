/**
 * Best-effort FCM push. Uses the legacy HTTP API with FCM_SERVER_KEY.
 * If the key is unset or there are no tokens, this is a silent no-op —
 * notifications are always stored in the DB regardless of push delivery.
 */

const FCM_ENDPOINT = 'https://fcm.googleapis.com/fcm/send';
const BATCH_SIZE = 500;

const sendPush = async (tokens, { title, body, data }) => {
  const serverKey = process.env.FCM_SERVER_KEY;
  if (!serverKey || !tokens.length) return { pushed: 0 };

  let pushed = 0;
  for (let i = 0; i < tokens.length; i += BATCH_SIZE) {
    const batch = tokens.slice(i, i + BATCH_SIZE);
    try {
      const res = await fetch(FCM_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `key=${serverKey}`,
        },
        body: JSON.stringify({
          registration_ids: batch,
          notification: { title, body },
          data: data || {},
        }),
      });
      if (res.ok) pushed += batch.length;
      else console.warn(`FCM push failed with status ${res.status}`);
    } catch (err) {
      console.warn('FCM push error:', err.message);
    }
  }
  return { pushed };
};

module.exports = { sendPush };
