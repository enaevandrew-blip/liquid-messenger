import PocketBase from 'pocketbase';

export const pb = new PocketBase('https://some-lines-allow.loca.lt');

pb.beforeSend = (req) => {
  req.headers['bypass-tunnel-reminder'] = 'true';
};