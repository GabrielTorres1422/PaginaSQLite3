var express = require('express');
var router = express.Router();
//Constante de cookieParser para hacer uso de cookies
const cookieParser = require('cookie-parser');
//Constante de Json Web Token para hacer uso de tokens de sesión
const jwt = require('jsonwebtoken');
// Obteniendo la configuracion de dotEnv para hacer uso de variables de entorno
require('dotenv').config()
// Agregando cookieParser a la lista de uso de las rutas de express
router.use(cookieParser());

// Obteniendo la peticion get de la ruta "/"
router.get('/', function(req, res, next) {
  const token = req.cookies.access_token; // Almacenando en una variable el token de sesión desde las cookies

  if (token != undefined & token != ''){ // Condicional para verificar que el token esté definido y no esté vacio

    jwt.verify(token, process.env.SECRET_KEY, (err, decoded) => { // Verificacion y decodificacion del token usando JWT
      if (err){
        res.redirect('/'); // Si hay un error en la verificacion se redirige a "/"
        console.log(err); // Imprimimos el error por consola para verificarlo
      }else{
        res.redirect('dashboard'); // Si no hay un error se redirije el usuario al dashboard
      }
      });
  } else{
      res.render('index', { title: 'Login NodeJS-Express', error: '' }); // Si no existe un token se carga la pagina con normalidad
  }
});

// Obteniendo la peticion post de la ruta "/login"
router.post('/login', (req, res) => {
    const { email, password } = req.body;
    // Comparación con variables de entorno
    if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
        console.log("Acceso concedido");
        // Redirigir a la ruta de éxito
        const token = jwt.sign({ userId: 1, userName: process.env.ADMIN_USER }, process.env.SECRET_KEY, { expiresIn: '1h' });
        // Guardado del token en una cookie usando cookieparser
        res.cookie('access_token', token, {
          httpOnly: true,       // Protege contra ataques XSS (JS no puede leerla)
          secure: true,         // Solo se envía por HTTPS (usa false en localhost)
          sameSite: 'strict',   // Previene ataques CSRF
          maxAge: 3600000       // Tiempo de vida en milisegundos (1 hora)
        });
        // Redirigir a la ruta de éxito
        res.redirect('/dashboard');
    } else {
        console.log("Acceso denegado");
        // Redirigir o enviar error si las credenciales no coinciden
        res.render('index', { title: 'Login NodeJS-Express', error: 'Error al iniciar sesión, por favor verifique sus datos!' });
    }
});

router.get('/dashboard', function(req, res, next) {
  const token = req.cookies.access_token; // Almacenando en una variable el token de sesión desde las cookies
  if (token != undefined & token != ''){
      jwt.verify(token, process.env.SECRET_KEY, (err, decoded) => { // Verificacion y decodificacion del token usando JWT
      if (err){
        res.redirect('/'); // Si hay un error en la verificacion se redirige a "/"
        console.log(err); // Imprimimos el error por consola para verificarlo
      }else{
       res.render('dashboard', { user: decoded.userName }); //renderizando la ruta dashboard con los datos obtenidos del token
      }
      });
  } else {
    res.redirect('/') // Si no existe un token o está vacio se redirecciona al login
  }
});

router.post('/logout', (req, res) => {
    res.clearCookie('access_token', {
        httpOnly: true,
        secure: true,     
        sameSite: 'strict'
    });
    
    res.redirect('/');
});

module.exports = router;
