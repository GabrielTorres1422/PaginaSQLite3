class Task {
    constructor(id, title, description, completed = false) {
        this.id = id || Date.now();
        this.title = title;
        this.description = description;
        this.completed = completed;
    }

    toggle() {
        this.completed = !this.completed;
    }
}

class TaskManager {
    constructor(tasksArray = []) {
        // Convierte los datos de la cookie en objetos reales
        this.tasks = tasksArray.map(t => new Task(t.id, t.title, t.description, t.completed));
    }

    edit(id, newTitle, newDescription) {
        // Buscamos la tarea usando el ID
        // Usamos '==' por si un ID viene como String y el otro como Número
        const task = this.tasks.find(t => t.id == id);
        
        if (task) {
            // Si el usuario no envía un campo, mantenemos el valor que ya tenía
            task.title = newTitle !== undefined ? newTitle : task.title;
            task.description = newDescription !== undefined ? newDescription : task.description;
            return true; // Indicamos que la edición fue exitosa
        }
        
        return false; // Por si no se encontró la tarea
    }

   
    add(title, description) {
        const newTask = new Task(null, title, description);
        this.tasks.push(newTask);
    }

    delete(id) {
        this.tasks = this.tasks.filter(t => t.id != id);
    }

    toggle(id) {
        const task = this.tasks.find(t => t.id == id);
        if (task) task.toggle();
    }

    getTasks() {
        return this.tasks;
    }
}

module.exports = { Task, TaskManager };