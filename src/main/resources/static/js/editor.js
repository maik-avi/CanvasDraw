import { iniciarArchivos } from "./editor/archivos.js";
import { iniciarAtajos } from "./editor/atajos.js";
import { iniciarColores } from "./editor/colores.js";
import { iniciarGuardado } from "./editor/guardado.js";
import { iniciarHistorial } from "./editor/historial.js";
import { iniciarInteraccionLienzo } from "./editor/interaccion-lienzo.js";
import { pintarLienzo } from "./editor/lienzo.js";
import { iniciarPortapapeles } from "./editor/portapapeles.js";
import { iniciarSeleccion } from "./editor/seleccion.js";

const seleccion = iniciarSeleccion({ pintarDibuix, registrarCambio });
const historial = iniciarHistorial({ pintarDibuix, terminarEdicion: seleccion.terminarEdicion });

iniciarArchivos({ pintarDibuix, registrarCambio, restaurarEstado: historial.restaurarEstado });
iniciarPortapapeles({ pintarDibuix, registrarCambio, eliminarSeleccion: seleccion.eliminarSeleccion });
iniciarInteraccionLienzo({
    pintarDibuix,
    registrarCambio,
    seleccionarFigura: seleccion.seleccionarFigura,
    ponerInformacionParaEditar: seleccion.ponerInformacionParaEditar
});
iniciarAtajos({ pintarDibuix, registrarCambio });

iniciarColores();
historial.recuperarHistorialEditor();
pintarDibuix();
iniciarGuardado();

function registrarCambio(antes, descripcion) {
    historial.registrarCambio(antes, descripcion);
}

function pintarDibuix() {
    pintarLienzo();
    seleccion.actualizarLista();
    historial.actualizarBotonesHistorial();
}
