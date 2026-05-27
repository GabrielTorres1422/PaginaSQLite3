function activarEdicion(id) {
            const item = document.getElementById(`task-${id}`);
            if (item) {
                item.querySelector('.task-view-mode').style.display = 'none';
                item.querySelector('.task-edit-mode').style.display = 'flex';
            }
        }

        function cancelarEdicion(id) {
            const item = document.getElementById(`task-${id}`);
            if (item) {
                item.querySelector('.task-view-mode').style.display = 'flex';
                item.querySelector('.task-edit-mode').style.display = 'none';
            }
        }