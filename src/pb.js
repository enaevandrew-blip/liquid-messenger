import PocketBase from 'pocketbase';

// Подключаемся к нашему локальному серверу PocketBase
export const pb = new PocketBase('http://127.0.0.1:8090');