/* Shared live sync for the trip games.
   Uses a free public MQTT broker over secure WebSocket. Every message is "retained",
   so a phone that joins late (or reconnects) immediately gets the latest players, state and votes.
   No per-connection daily limit, unlike the previous ntfy.sh relay. */
window.LiveSync = function (room, h) {
  const BROKER = "wss://broker.emqx.io:8084/mqtt";
  const base = "showlow/v3/" + room + "/";
  let open = false, dead = false;
  const noop = { pub() {}, close() {} };
  if (!window.mqtt) { setTimeout(() => h.fail && h.fail(), 0); return noop; }
  const c = mqtt.connect(BROKER, {
    clientId: "sl_" + Math.random().toString(36).slice(2, 12),
    clean: true, connectTimeout: 8000, reconnectPeriod: 2500, keepalive: 30, resubscribe: true
  });
  const to = setTimeout(() => { if (!open && !dead) { api.close(); h.fail && h.fail(); } }, 12000);
  c.on("connect", () => {
    h.status && h.status(true);
    c.subscribe(base + "#", { qos: 1 }, err => {
      if (err || dead || open) return;
      open = true; clearTimeout(to); h.open && h.open();
    });
  });
  c.on("offline", () => h.status && h.status(false));
  c.on("message", (topic, payload) => {
    if (dead || !topic.startsWith(base)) return;
    let m = null;
    if (payload && payload.length) { try { m = JSON.parse(payload.toString()); } catch (e) { return; } }
    h.msg(topic.slice(base.length).split("/"), m);
  });
  const api = {
    pub(path, obj) {
      if (dead) return;
      c.publish(base + path, obj == null ? "" : JSON.stringify(obj), { qos: 1, retain: true },
        err => { if (err && h.err) h.err(err); });
    },
    say(path, obj) {
      if (dead) return;
      c.publish(base + path, JSON.stringify(obj || {}), { qos: 1, retain: false });
    },
    close() { dead = true; clearTimeout(to); try { c.end(true); } catch (e) {} }
  };
  return api;
};
