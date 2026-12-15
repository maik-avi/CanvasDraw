import { guardarConfiguracionLocal, recuperarConfiguracionLocal } from "../almacenamiento.js";
import { selectorColor, selectorMida, selectorModo, selectorRellenado } from "./estado.js";

let coloresRecientes = [];
const paletaColores = document.getElementById("coloresRecientes");

function recordarColor(color) {
    coloresRecientes = [
        color,
        ...coloresRecientes.filter(reciente => reciente !== color)
    ].slice(0, 10);

    guardarConfiguracionEditor();
    pintarColoresRecientes();
}

function pintarColoresRecientes() {
    paletaColores.replaceChildren();

    for (const color of coloresRecientes) {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.style.backgroundColor = color;
        boton.title = color;
        boton.setAttribute("aria-label", `Utilitza el color ${color}`);

        boton.addEventListener("click", () => {
            selectorColor.value = color;
            recordarColor(color);
        });

        paletaColores.append(boton);
    }
}

export function guardarConfiguracionEditor() {
    guardarConfiguracionLocal({
        modo: selectorModo.value,
        color: selectorColor.value,
        mida: selectorMida.value,
        relleno: selectorRellenado.value,
        coloresRecientes: coloresRecientes
    });
}

function recuperarConfiguracionEditor() {
    const configuracion = recuperarConfiguracionLocal();

    if (configuracion === null) {
        return;
    }

    selectorModo.value = configuracion.modo;
    selectorColor.value = configuracion.color;
    selectorMida.value = configuracion.mida;
    selectorRellenado.value = configuracion.relleno;

    coloresRecientes = Array.isArray(configuracion.coloresRecientes)
    ? configuracion.coloresRecientes.slice(0, 10)
    : [];
}

export function iniciarColores() {
    selectorColor.addEventListener("change", () => {
        recordarColor(selectorColor.value);
    });

    const herramientas = [
        selectorModo,
        selectorColor,
        selectorMida,
        selectorRellenado
    ];

    for (const herramienta of herramientas) {
        herramienta.addEventListener("input", guardarConfiguracionEditor);
    }

    recuperarConfiguracionEditor();
    pintarColoresRecientes();
}
