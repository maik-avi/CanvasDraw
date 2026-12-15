import { estadoEditor, figures, idsSeleccionados, modificarX, modificarY } from "./estado.js";

const atajosEdicion = {
    c: "copiarFiguras",
    v: "pegarFiguras",
    d: "duplicarFiguras"
};

const desplazamientosFlechas = {
    ArrowLeft:  { dx: -5, dy: 0 },
    ArrowRight: { dx: 5, dy: 0 },
    ArrowUp:    { dx: 0, dy: -5 },
    ArrowDown:  { dx: 0, dy: 5 }
};

export function iniciarAtajos({ pintarDibuix, registrarCambio }) {
    const ayudaAtajos = document.getElementById("ayudaAtajos");

    document.addEventListener("keydown", (event) => {
        const campo = event.target;

        if (campo.matches("input, textarea, select") || campo.isContentEditable) {
            return;
        }

        if (ayudaAtajos.open || estadoEditor.punteroActivo !== null || event.altKey) {
            return;
        }

        if (event.key === "?" && !event.ctrlKey && !event.metaKey) {
            event.preventDefault();
            ayudaAtajos.showModal();
            return;
        }

        if (event.shiftKey) {
            return;
        }

        const conModificador = event.ctrlKey || event.metaKey;

        const desplazamiento = desplazamientosFlechas[event.key];

        if (!conModificador && desplazamiento) {
            const seleccion = figures.filter(figura => idsSeleccionados.has(figura.id));

            if (seleccion.length === 0) {
                return;
            }

            event.preventDefault();

            if (event.repeat) {
                return;
            }

            const antes = JSON.stringify(figures);

            for (const figura of seleccion) {
                figura.x += desplazamiento.dx;
                figura.y += desplazamiento.dy;
            }

            const figuraEditada = seleccion.find(figura => figura.id === estadoEditor.idFiguraSeleccionada);

            if (figuraEditada) {
                modificarX.value = figuraEditada.x;
                modificarY.value = figuraEditada.y;
            }

            registrarCambio(antes, "Se han movido las figuras con el teclado");
            pintarDibuix();
            return;
        }

        let idBoton;

        if (conModificador) {
            idBoton = atajosEdicion[event.key.toLowerCase()];
        } else if (event.key === "Delete") {
            idBoton = "eliminarSeleccion";
        }

        if (!idBoton) {
            return;
        }

        event.preventDefault();

        if (!event.repeat) {
            document.getElementById(idBoton).click();
        }
    });
}
