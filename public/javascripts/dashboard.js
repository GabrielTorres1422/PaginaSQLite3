function activarEdicion(id) {
    const item = document.getElementById('task-' + id);
    if (item) {
        const vista = item.querySelector('.task-view-mode');
        const form = item.querySelector('.task-edit-mode');
        if (vista && form) {
            vista.style.display = 'none';
            form.style.display = 'block';
        }
    }
}

function cancelarEdicion(id) {
    const item = document.getElementById('task-' + id);
    if (item) {
        const vistaLectura = item.querySelector('.task-view-mode');
        const formularioEdicion = item.querySelector('.task-edit-mode');
        
        if (vistaLectura && formularioEdicion) {
            vistaLectura.style.setProperty('display', 'flex', 'important');
            formularioEdicion.style.setProperty('display', 'none', 'important');
        }
    }
}