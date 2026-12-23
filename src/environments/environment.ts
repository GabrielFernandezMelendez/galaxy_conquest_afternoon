// Configuración pública de la app web. No es un secreto: el acceso a los datos lo controlan firestore.rules.
type ModoRed = 'local' | 'amigos' | 'servidor';
export const environment = {
  red: 'servidor' as ModoRed,
  web: 'https://galaxy-conquest-afternoon.web.app',
  firebase: {
    projectId: 'galaxy-conquest-afternoon',
    appId: '1:871814921937:web:b5cb44230deb7903e18ff0',
    storageBucket: 'galaxy-conquest-afternoon.firebasestorage.app',
    apiKey: 'AIzaSyAhq7fopjlBdyqlupv7C_n0eg2x9jBmB80',
    authDomain: 'galaxy-conquest-afternoon.firebaseapp.com',
    messagingSenderId: '871814921937',
  },
};
