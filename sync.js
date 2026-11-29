/* Shared live sync for the trip games.
   Uses a free public MQTT broker over secure WebSocket (MQTT 5).
   - Messages are "retained" so a phone that joins late (or reconnects) gets the latest players, state and votes.
   - Every message expires on the broker after KEEP_SECONDS (12h by default, games can ask for longer), so nothing is kept long-term.
   - wipeAll() deletes everything this game has stored on the broker right away. */
window.LiveSync = function (room, h, opts) {
  const BROKER = "wss://broker.hivemq.com:8884/mqtt";
  const KEEP_SECONDS = (opts && opts.keepSeconds) || 12 * 60 * 60;
  const base = "showlow/v3/" + room + "/";
  const seen = new Set();
  let open = false, dead = false;
  const noop = { pub() {}, say() {}, wipeAll() {}, close() {} };
  if (!window.mqtt) { setTimeout(() => h.fail && h.fail(), 0); return noop; }
  const c = mqtt.connect(BROKER, {
    protocolVersion: 5,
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
  c.on("message", (topic, payload, packet) => {
    if (dead || !topic.startsWith(base)) return;
    const path = topic.slice(base.length);
    if (packet && packet.retain !== undefined) seen.add(path);
    let m = null;
    if (payload && payload.length) { try { m = JSON.parse(payload.toString()); } catch (e) { return; } }
    h.msg(path.split("/"), m);
  });
  const api = {
    pub(path, obj) {
      if (dead) return;
      seen.add(path);
      c.publish(base + path, obj == null ? "" : JSON.stringify(obj),
        { qos: 1, retain: true, properties: { messageExpiryInterval: KEEP_SECONDS } },
        err => { if (err && h.err) h.err(err); });
    },
    say(path, obj) {
      if (dead) return;
      c.publish(base + path, JSON.stringify(obj || {}),
        { qos: 1, retain: false, properties: { messageExpiryInterval: 60 } });
    },
    /* delete every stored message of this game from the broker */
    wipeAll(done) {
      if (dead) return done && done();
      /* clear the game state first: every phone sees it and leaves the game (so nobody re-sends their name),
         then clear everything else, twice a moment apart to catch any late re-send */
      const rest = () => [...seen].filter(p => p !== "st" && p !== "ping" && p !== "stx");
      const clear = list => Promise.all(list.map(p => new Promise(r => c.publish(base + p, "", { qos: 1, retain: true }, () => r()))));
      clear(["st"])
        .then(() => new Promise(r => setTimeout(r, 1500)))
        .then(() => clear(rest()))
        .then(() => new Promise(r => setTimeout(r, 2500)))
        .then(() => clear(rest()))
        .then(() => done && done());
    },
    close() { dead = true; clearTimeout(to); try { c.end(true); } catch (e) {} }
  };
  return api;
};
