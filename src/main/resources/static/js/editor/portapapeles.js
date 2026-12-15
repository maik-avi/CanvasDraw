import { estadoEditor, figures, idsSeleccionados } from "./estado.js";

export function iniciarPortapapeles({ pintarDibuix, registrarCambio, eliminarSeleccion }) {
    document.getElementById("recortarFiguras").addEventListener("click", () => {
            if (copiarSeleccion()) {
                eliminarSeleccion();
            }
    });

    let figurasCopiadas = [];

    const botonPegar = document.getElementById("pegarFiguras");

    function copiarSeleccion() {
        const seleccion = figures.filter(figura => idsSeleccionados.has(figura.id));

        if (seleccion.length === 0 || estadoEditor.punteroActivo !== null) {
            return false;
        }

        figurasCopiadas = structuredClone(seleccion);
        botonPegar.disabled = false;
        return true;
    }

    document.getElementById("copiarFiguras").addEventListener("click", copiarSeleccion);

    function insertarCopias(origen, accion) {
        if (origen.length === 0 || estadoEditor.punteroActivo !== null) {
            return;
        }

        const antes = JSON.stringify(figures);
        const copias = structuredClone(origen);

        for (const figura of copias) {
            figura.id = estadoEditor.seguentId++;
            figura.x += 15;
            figura.y += 15;
            figures.push(figura);
        }

        registrarCambio(antes, `${accion}: ${copias.length}`);
        pintarDibuix();
    }

    botonPegar.addEventListener("click", () => {
        insertarCopias(figurasCopiadas, "Figuras pegadas");
    });

    document.getElementById("duplicarFiguras").addEventListener("click", () => {
        const seleccion = figures.filter(figura => idsSeleccionados.has(figura.id));
        insertarCopias(seleccion, "Figuras duplicadas");
    });
}
