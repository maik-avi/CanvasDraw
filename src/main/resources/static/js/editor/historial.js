import { guardarFigurasLocal, guardarHistorialLocal, recuperarHistorialLocal } from "../almacenamiento.js";
import { camposEdicion, estadoEditor, figures, nombreFigura } from "./estado.js";

export function iniciarHistorial({ pintarDibuix, terminarEdicion }) {
    const listaHistorial = document.getElementById("historialCambios");
    const historialCambios = [];

    const cambiosDeshacer = [];
    const cambiosRehacer = [];
    const limiteCambios = 6;

    function registrarCambio(antes, descripcion) {
        const despues = JSON.stringify(figures);

        if (antes === despues) {
            return;
        }

        cambiosDeshacer.push({
            antes,
            despues,
            descripcion
        });

        if (cambiosDeshacer.length > limiteCambios) {
            cambiosDeshacer.shift();
        }

        cambiosRehacer.length = 0;

        registrarAccion(descripcion);
        guardarFigurasLocal(figures);
    }

    function restaurarEstado(estado) {
        figures.splice(0, figures.length, ...JSON.parse(estado));

        guardarFigurasLocal(figures);

        estadoEditor.idFiguraSeleccionada = null;
        nombreFigura.textContent = "Ninguna seleccionada";

        for (const campo of camposEdicion) {
            campo.disabled = true;

            delete campo.dataset.estadoAnterior;
            delete campo.dataset.parametroModificado;
        }

        pintarDibuix();
    }

    function deshacer() {
        if (estadoEditor.punteroActivo !== null) {
            return;
        }

        for (const campo of camposEdicion) {
            terminarEdicion(campo);
        }

        if (cambiosDeshacer.length === 0) {
            return;
        }

        const cambio = cambiosDeshacer.pop();

        cambiosRehacer.push(cambio);

        restaurarEstado(cambio.antes);

        registrarAccion(
            `Se ha deshecho: ${cambio.descripcion}`
        );
    }

    function rehacer() {
        if (estadoEditor.punteroActivo !== null) {
            return;
        }

        for (const campo of camposEdicion) {
            terminarEdicion(campo);
        }

        if (cambiosRehacer.length === 0) {
            return;
        }

        const cambio = cambiosRehacer.pop();

        cambiosDeshacer.push(cambio);

        restaurarEstado(cambio.despues);

        registrarAccion(
            `Se ha rehecho: ${cambio.descripcion}`
        );
    }

    document.getElementById("deshacer").addEventListener("click", deshacer);
    document.getElementById("rehacer").addEventListener("click", rehacer);

    function guardarHistorialEditor() {
        guardarHistorialLocal({
            historial: historialCambios,
            deshacer: cambiosDeshacer,
            rehacer: cambiosRehacer,
            siguienteId: estadoEditor.seguentId,
            figuras: JSON.stringify(figures)
        });
    }

    function recuperarHistorialEditor() {
        const estado = recuperarHistorialLocal();

        if (estado === null) {
            return;
        }

        historialCambios.splice(
            0,
            historialCambios.length,
            ...estado.historial
        );

        estadoEditor.seguentId = Math.max(estadoEditor.seguentId, estado.siguienteId);

        if (estado.figuras === JSON.stringify(figures)) {
            cambiosDeshacer.splice(
                0,
                cambiosDeshacer.length,
                ...estado.deshacer.slice(-limiteCambios)
            );

            cambiosRehacer.splice(
                0,
                cambiosRehacer.length,
                ...estado.rehacer.slice(-limiteCambios)
            );
        }

        listaHistorial.replaceChildren();

        for (const descripcion of historialCambios) {
            const item = document.createElement("li");
            item.textContent = descripcion;
            listaHistorial.append(item);
        }
    }

    function registrarAccion(descripcion) {
        historialCambios.push(descripcion);

        const item = document.createElement("li");
        item.textContent = descripcion;

        listaHistorial.append(item);

        guardarHistorialEditor();
    }

    function actualizarBotonesHistorial() {
        document.getElementById("deshacer").disabled =
            cambiosDeshacer.length === 0;

        document.getElementById("rehacer").disabled =
            cambiosRehacer.length === 0;
    }

    return { registrarCambio, restaurarEstado, recuperarHistorialEditor, actualizarBotonesHistorial };
}
