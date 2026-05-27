const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Definimos la ruta donde se guardará el archivo físico de la base de datos
const dbPath = path.join(__dirname, 'usuarios.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error al conectar a SQLite:', err.message);
    } else {
        console.log('Conectado con éxito a la base de datos SQLite (usuarios.db).');
    }
});

// Inicializamos la base de datos y creamos la tabla si no existe
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            apellido TEXT NOT NULL,
            correo TEXT UNIQUE NOT NULL,
            contrasena TEXT NOT NULL,
            foto_perfil TEXT
        )
    `, (err) => {
        if (err) {
            console.error('Error al crear la tabla de usuarios:', err.message);
        } else {
            console.log('Tabla de usuarios verificada/creada correctamente.');
        }
    });
});

module.exports = db;