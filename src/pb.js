import PocketBase from 'pocketbase';

export const pb = new PocketBase('https://cool-hoops-repeat.loca.lt');

pb.beforeSend = (req) => {
  req.headers['bypass-tunnel-reminder'] = 'true';
};