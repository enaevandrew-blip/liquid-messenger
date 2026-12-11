import PocketBase from 'pocketbase';

// ✅ Актуальный URL от LocalTunnel
export const pb = new PocketBase('https://some-bushes-help.loca.lt');

// 🛡️ Обходим заглушку LocalTunnel (обязательно!)
pb.beforeSend = (req) => {
  req.headers['bypass-tunnel-reminder'] = 'true';
};