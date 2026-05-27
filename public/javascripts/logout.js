async function enviarPost() {
    try {
        const response = await fetch('/logout', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            // body: JSON.stringify({ id: 123 }) 
        });

        if (response.ok) {
            console.log("Petición exitosa");
            window.location.href = '/'; // Redirigir despues del POST
        }
    } catch (error) {
        console.error("Error en la petición:", error);
    }
}