// El objeto carro guarda la información de la consulta.
// Es equivalente al objeto alumno del ejemplo de la maestra.
const carro = {
    marca: '',
    modelos: [],

    // length devuelve cuántos elementos contiene el arreglo de modelos.
    Cantidad: function () {
        return this.modelos.length;
    }
};

// Guardamos las referencias a los elementos HTML para utilizarlas después.
// Los textos entre comillas coinciden con los atributos id del HTML.
const formulario = document.getElementById('formularioCarro');
const opciones = document.getElementById('opciones');
const botonCalcular = document.getElementById('calcular');
const resultado = document.getElementById('resultado');
const seccionModelos = document.getElementById('seccionModelos');
const tablaModelos = document.getElementById('tablaModelos');
const filtro = document.getElementById('filtro');
const mensajeFiltro = document.getElementById('mensajeFiltro');

function mostrarCampos() {
    // Al cambiar la opción, ocultamos los resultados anteriores.
    seccionModelos.hidden = true;
    resultado.textContent = '';
    botonCalcular.textContent = 'Mostrar';
}

// async nos permite esperar la respuesta de Internet utilizando await.
// Conservamos el nombre vaciado como en el código de la maestra.
async function vaciado(evento) {
    // Evita que el formulario recargue la página al presionar Mostrar o Enter.
    evento.preventDefault();

    // Si ya hay una consulta en proceso, no iniciamos otra.
    if (botonCalcular.disabled) {
        return;
    }

    // Copiamos la marca del input al objeto y quitamos los espacios sobrantes.
    carro.marca = document.getElementById('marca').value.trim();

    if (carro.marca === '' || opciones.value === '') {
        resultado.textContent = 'Captura una marca y selecciona una opción.';
        return;
    }

    // Guardamos la opción para que el switch use la selección de este envío.
    const opcionElegida = opciones.value;
    carro.modelos = [];
    seccionModelos.hidden = true;
    filtro.value = '';
    resultado.textContent = 'Consultando la API...';
    botonCalcular.disabled = true;
    opciones.disabled = true;
    botonCalcular.textContent = 'Consultando...';

    // Si la API tarda más de 20 segundos, cancelamos para permitir otro intento.
    const controlador = new AbortController();
    const temporizador = setTimeout(function () {
        controlador.abort();
    }, 20000);

    // try contiene las operaciones que pueden fallar, como conectarse a Internet.
    try {
        // Esta es la dirección común a las consultas de vehículos.
        const urlBase = 'https://vpic.nhtsa.dot.gov/api/vehicles/';

        // Endpoint: GetModelsForMake/{marca}.
        // encodeURIComponent permite enviar la marca con caracteres especiales.
        // format=json indica que queremos los datos en formato JSON.
        const url = urlBase + 'GetModelsForMake/' +
            encodeURIComponent(carro.marca) + '?format=json';

        // fetch realiza la solicitud HTTP; GET se utiliza para obtener datos.
        // await espera a recibir la respuesta antes de continuar.
        const respuesta = await fetch(url, {
            method: 'GET',
            signal: controlador.signal
        });

        // ok indica que el servidor respondió con un código de éxito.
        // Por ejemplo, HTTP 500 significa que hubo un error del servidor.
        if (!respuesta.ok) {
            throw new Error('Error del servidor. Código HTTP: ' + respuesta.status);
        }

        // Convierte el JSON de la respuesta en un objeto de JavaScript.
        const datos = await respuesta.json();

        // Results es la propiedad donde esta API entrega la lista de modelos.
        if (!datos || !Array.isArray(datos.Results)) {
            throw new Error('La API devolvió datos con un formato inesperado.');
        }

        // Copiamos los modelos al arreglo del objeto carro.
        carro.modelos = datos.Results;

        if (carro.Cantidad() === 0) {
            resultado.textContent = 'No se encontraron modelos para ' + carro.marca +
                '. Revisa el nombre de la marca.';
            return;
        }

        // Estos textos se utilizan en las opciones del switch.
        const generales = 'Marca consultada: ' + carro.marca;
        const cantidad = 'Cantidad de modelos: ' + carro.Cantidad();

        // switch elige qué información mostrar según el select del formulario.
        switch (opcionElegida) {
            case 'modelos':
                resultado.textContent = generales + '\n' + cantidad;
                seccionModelos.hidden = false;
                mostrarModelos();
                break;

            case 'cantidad':
                // Esta opción muestra solamente la marca y la cantidad.
                resultado.textContent = generales + '\n' + cantidad;
                break;

            case 'ficha':
                // join une los textos y coloca un salto de línea entre ellos.
                resultado.textContent = [
                    generales,
                    cantidad,
                    'Fuente: NHTSA - vPIC',
                    'Método HTTP: GET',
                    'Formato de respuesta: JSON'
                ].join('\n');
                seccionModelos.hidden = false;
                mostrarModelos();
                break;
        }
    } catch (error) {
        // Si falla la conexión, el servidor o la lectura del JSON, llegamos aquí.
        if (error.name === 'AbortError') {
            resultado.textContent = 'La consulta tardó demasiado. Intenta de nuevo.';
        } else if (error instanceof TypeError) {
            resultado.textContent = 'No se pudo conectar con la API. Revisa tu conexión a Internet.';
        } else {
            resultado.textContent = 'No se pudo completar la consulta. ' + error.message;
        }
    } finally {
        // finally se ejecuta tanto si la consulta funciona como si falla.
        clearTimeout(temporizador);
        botonCalcular.disabled = false;
        opciones.disabled = false;
        botonCalcular.textContent = 'Mostrar';
    }
}

function mostrarModelos() {
    // replaceChildren sin argumentos elimina las filas de la búsqueda anterior.
    tablaModelos.replaceChildren();

    // Convertimos el filtro a minúsculas para ignorar mayúsculas al comparar.
    const texto = filtro.value.trim().toLowerCase();
    let numero = 0;

    // for...of recorre el arreglo, igual que el ciclo del ejemplo de la maestra.
    for (const modelo of carro.modelos) {
        // Model_Name y Make_Name son nombres de propiedades definidos por la API.
        // Ignoramos registros incompletos para no intentar leer datos inexistentes.
        if (!modelo || typeof modelo.Model_Name !== 'string') {
            continue;
        }

        // includes comprueba si el nombre del modelo contiene el filtro escrito.
        if (modelo.Model_Name.toLowerCase().includes(texto)) {
            numero++;
            const fila = document.createElement('tr');
            const valores = [
                numero,
                modelo.Make_Name,
                modelo.Model_Name,
                modelo.Model_ID
            ];

            for (const valor of valores) {
                // Creamos una celda para cada dato del modelo.
                const celda = document.createElement('td');
                // textContent muestra texto literal y no ejecuta HTML de la API.
                celda.textContent = valor == null ? 'Sin dato' : String(valor);
                fila.appendChild(celda);
            }

            // Agregamos la fila terminada al cuerpo de la tabla.
            tablaModelos.appendChild(fila);
        }
    }

    mensajeFiltro.textContent = 'Mostrando ' + numero + ' de ' + carro.Cantidad() + ' modelos.';
}

// Al cambiar el select se limpia la vista, como en el proyecto de alumnos.
opciones.addEventListener('change', mostrarCampos);

// Al enviar el formulario se capturan los datos y se consulta la API.
formulario.addEventListener('submit', vaciado);

// Al escribir en el filtro se actualiza la tabla sin consultar otra vez la API.
filtro.addEventListener('input', mostrarModelos);

// Establecemos la vista inicial al abrir la página.
mostrarCampos();
