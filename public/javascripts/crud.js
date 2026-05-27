function toggleEdit(id) {
    const viewRow = document.getElementById('row-view-' + id);
    const editRow = document.getElementById('row-edit-' + id);
    
    if (viewRow.style.display === 'none') {
        viewRow.style.display = 'table-row';
        editRow.style.display = 'none';
    } else {
        viewRow.style.display = 'none';
        editRow.style.display = 'table-row';
    }
}