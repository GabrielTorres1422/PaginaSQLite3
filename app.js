const express = require('express');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');
const path = require('path');
const multer = require('multer'); 
const fs = require('fs');
const db = require('./database/conection');

// --- IMPORTACIÓN DE TUS CLASES ---
const { TaskManager } = require('./models/TaskManager'); 

dotenv.config();
const app = express();

// --- CONFIGURACIÓN DE MULTER (SUBIDA DE ARCHIVOS) ---
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + file.originalname;
        cb(null, uniqueSuffix);
    }
});
const upload = multer({ storage: storage });

// --- CONFIGURACIONES ---
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// --- MIDDLEWARES DE SEGURIDAD ---
const authMiddleware = (req, res, next) => {
    const token = req.cookies.access_token;
    if (!token) return res.redirect('/');
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        res.clearCookie('access_token').redirect('/');
    }
};

const adminMiddleware = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.redirect('/dashboard');
    }
};

// --- RUTAS DE ACCESO (LOGIN) ---
app.get('/', (req, res) => {
    if (req.cookies.access_token) return res.redirect('/dashboard');
    res.render('login', { error: null });
});

app.post('/login', (req, res) => {
    try {
        const { email, contrasena } = req.body;
        const userEmail = email ? email.trim() : '';
        const userPass = contrasena ? contrasena.trim() : '';
        const envEmail = process.env.USER_LOGIN ? process.env.USER_LOGIN.trim() : '';
        const envPass = process.env.USER_PASS ? process.env.USER_PASS.trim() : '';
        const secret = process.env.JWT_SECRET || 'llave_auxiliar_por_si_falla_env';

        if (userEmail === envEmail && userPass === envPass) {
            const token = jwt.sign({ email: userEmail, role: 'admin' }, secret, { expiresIn: '1h' });
            res.cookie('access_token', token, { httpOnly: true, secure: false });
            return res.redirect('/crud');
        } 

        db.get(`SELECT * FROM usuarios WHERE correo = ? AND contrasena = ?`, [userEmail, userPass], (err, row) => {
            if (err) {
                console.error("Error consultando la DB:", err);
                return res.status(500).send("Error interno del servidor");
            }

            if (row) {
                const token = jwt.sign({ 
                    id: row.id, 
                    email: row.correo, 
                    nombre: row.nombre,
                    apellido: row.apellido,
                    foto_perfil: row.foto_perfil,
                    role: 'user' 
                }, secret, { expiresIn: '1h' });

                res.cookie('access_token', token, { httpOnly: true, secure: false });
                return res.redirect('/dashboard');
            } else {
                return res.render('login', { error: 'Correo o contraseña incorrectos' });
            }
        });

    } catch (error) {
        console.error("ERROR CRÍTICO EN LOGIN:", error);
        res.status(500).send("Error interno del servidor");
    }
});

app.get('/logout', (req, res) => {
    res.clearCookie('access_token').redirect('/');
});

// --- NUEVAS RUTAS DE REGISTRO PÚBLICO (SIGNUP) ---
app.get('/signup', (req, res) => {
    if (req.cookies.access_token) return res.redirect('/dashboard');
    res.render('signup', { error: null });
});

app.post('/signup', upload.single('foto_perfil'), (req, res) => {
    const { nombre, apellido, correo, contrasena } = req.body;
    
    // Asignar archivo subido o avatar por defecto
    const foto_perfil = req.file ? `/uploads/${req.file.filename}` : 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
    
    // Verificar si el correo ya existe
    db.get(`SELECT * FROM usuarios WHERE correo = ?`, [correo], (err, row) => {
        if (row) {
            return res.render('signup', { error: 'El correo electrónico ya está registrado.' });
        }

        const query = `INSERT INTO usuarios (nombre, apellido, correo, contrasena, foto_perfil) VALUES (?, ?, ?, ?, ?)`;
        db.run(query, [nombre, apellido, correo, contrasena, foto_perfil], (err) => {
            if (err) {
                console.error("Error creando usuario en registro:", err);
                return res.render('signup', { error: 'Ocurrió un error al registrar la cuenta.' });
            }
            // Redirige al login tras un registro exitoso
            res.redirect('/');
        });
    });
});

// --- RUTAS DEL DASHBOARD (GESTIÓN DE TAREAS) ---
app.get('/dashboard', authMiddleware, (req, res) => {
    const rawData = req.cookies.tasks ? JSON.parse(req.cookies.tasks) : [];
    const manager = new TaskManager(rawData);
    
    res.render('dashboard', { 
        tasks: manager.getTasks(),
        user: req.user 
    });
});

app.get('/tasks/edit/:id', authMiddleware, (req, res) => {
    const rawData = req.cookies.tasks ? JSON.parse(req.cookies.tasks) : [];
    const manager = new TaskManager(rawData);
    const task = manager.getTasks().find(t => t.id == req.params.id);
    
    if (!task) return res.redirect('/dashboard'); 
    res.render('edit-task', { task: task, user: req.user });
});

app.post('/tasks/edit/:id', authMiddleware, (req, res) => {
    const { title, description } = req.body;
    const rawData = req.cookies.tasks ? JSON.parse(req.cookies.tasks) : [];
    const manager = new TaskManager(rawData);
    
    manager.edit(req.params.id, title, description); 
    res.cookie('tasks', JSON.stringify(manager.getTasks()));
    res.redirect('/dashboard');
});

app.post('/tasks/add', authMiddleware, (req, res) => {
    const { title, description } = req.body;
    const rawData = req.cookies.tasks ? JSON.parse(req.cookies.tasks) : [];
    const manager = new TaskManager(rawData);
    
    manager.add(title, description); 
    res.cookie('tasks', JSON.stringify(manager.getTasks()));
    res.redirect('/dashboard');
});

app.get('/tasks/toggle/:id', authMiddleware, (req, res) => {
    const rawData = req.cookies.tasks ? JSON.parse(req.cookies.tasks) : [];
    const manager = new TaskManager(rawData);
    
    manager.toggle(req.params.id); 
    res.cookie('tasks', JSON.stringify(manager.getTasks()));
    res.redirect('/dashboard');
});

app.get('/tasks/delete/:id', authMiddleware, (req, res) => {
    const rawData = req.cookies.tasks ? JSON.parse(req.cookies.tasks) : [];
    const manager = new TaskManager(rawData);
    
    manager.delete(req.params.id); 
    res.cookie('tasks', JSON.stringify(manager.getTasks()));
    res.redirect('/dashboard');
});

// --- RUTAS DEL CRUD DE USUARIOS (SOLO ADMIN) ---
app.get('/crud', authMiddleware, adminMiddleware, (req, res) => {
    db.all(`SELECT * FROM usuarios`, [], (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).send("Error al obtener usuarios");
        }
        res.render('crud', { usuarios: rows });
    });
});

app.post('/crud/add', authMiddleware, adminMiddleware, upload.single('foto_perfil'), (req, res) => {
    const { nombre, apellido, correo, contrasena } = req.body;
    const foto_perfil = req.file ? `/uploads/${req.file.filename}` : 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
    const query = `INSERT INTO usuarios (nombre, apellido, correo, contrasena, foto_perfil) VALUES (?, ?, ?, ?, ?)`;
    db.run(query, [nombre, apellido, correo, contrasena, foto_perfil], (err) => {
        if (err) console.error("Error creando usuario:", err);
        res.redirect('/crud');
    });
});

app.post('/crud/edit/:id', authMiddleware, adminMiddleware, upload.single('foto_perfil'), (req, res) => {
    const { nombre, apellido, correo, contrasena } = req.body;
    
    if (req.file) {
        const foto_perfil = `/uploads/${req.file.filename}`;
        const query = `UPDATE usuarios SET nombre = ?, apellido = ?, correo = ?, contrasena = ?, foto_perfil = ? WHERE id = ?`;
        db.run(query, [nombre, apellido, correo, contrasena, foto_perfil, req.params.id], (err) => {
            if (err) console.error("Error actualizando usuario:", err);
            res.redirect('/crud');
        });
    } else {
        db.get(`SELECT foto_perfil FROM usuarios WHERE id = ?`, [req.params.id], (err, row) => {
            const foto_actual = row ? row.foto_perfil : '';
            const query = `UPDATE usuarios SET nombre = ?, apellido = ?, correo = ?, contrasena = ?, foto_perfil = ? WHERE id = ?`;
            db.run(query, [nombre, apellido, correo, contrasena, foto_actual, req.params.id], (err) => {
                if (err) console.error("Error actualizando usuario:", err);
                res.redirect('/crud');
            });
        });
    }
});

app.get('/crud/delete/:id', authMiddleware, adminMiddleware, (req, res) => {
    db.get(`SELECT foto_perfil FROM usuarios WHERE id = ?`, [req.params.id], (err, row) => {
        if (row && row.foto_perfil && row.foto_perfil.startsWith('/uploads/')) {
            const filePath = path.join(__dirname, 'public', row.foto_perfil);
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
        db.run(`DELETE FROM usuarios WHERE id = ?`, [req.params.id], (err) => {
            if (err) console.error("Error eliminando usuario:", err);
            res.redirect('/crud');
        });
    });
});

// --- INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log(`Servidor en marcha en: http://localhost:4000`);
}); 

module.exports = app;