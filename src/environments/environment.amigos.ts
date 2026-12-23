// Versión para jugar con amigos sin servidor propio: los navegadores se conectan entre sí. Se publica en GitHub Pages.
type ModoRed = 'local' | 'amigos' | 'servidor';
export const environment = {
  red: 'amigos' as ModoRed,
  web: 'https://gabrielfernandezmelendez.github.io/galaxy_conquest_afternoon',
  firebase: {
    projectId: 'galaxy-conquest-afternoon',
    appId: '1:871814921937:web:b5cb44230deb7903e18ff0',
    storageBucket: 'galaxy-conquest-afternoon.firebasestorage.app',
    apiKey: 'AIzaSyAhq7fopjlBdyqlupv7C_n0eg2x9jBmB80',
    authDomain: 'galaxy-conquest-afternoon.firebaseapp.com',
    messagingSenderId: '871814921937',
  },
};
