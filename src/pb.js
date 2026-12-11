import PocketBase from 'pocketbase';

export const pb = new PocketBase('https://legal-taxes-rhyme.loca.lt');

pb.beforeSend = (req) => {
  req.headers['bypass-tunnel-reminder'] = 'true';
};