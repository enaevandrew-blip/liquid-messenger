import PocketBase from 'pocketbase';

export const pb = new PocketBase('https://metal-peaches-enter.loca.lt');

pb.beforeSend = (req) => {
  req.headers['bypass-tunnel-reminder'] = 'true';
};