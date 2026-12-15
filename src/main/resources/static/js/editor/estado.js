import { recuperarFigurasLocal } from "../almacenamiento.js";

export const canvas = document.getElementById("canvasDibuix");
export const ctx = canvas.getContext("2d");

export const selectorModo = document.getElementById("modo-de-dibujo");
export const selectorRellenado = document.getElementById("rellenado");

export const llistaFigures = document.getElementById("llistaFigures");

export const selectorColor = document.getElementById("color-set");
export const selectorMida = document.getElementById("mida");

export const nombreFigura = document.getElementById("nombre-figura");
export const modificarColor = document.getElementById("modificar-color");
export const modificarMida = document.getElementById("modificar-mida");
export const modificarX = document.getElementById("posicion-editable-X");
export const modificarY = document.getElementById("posicion-editable-Y");
export const modificarRelleno = document.getElementById("modificar-relleno");

export const camposEdicion = [
    modificarColor,
    modificarMida,
    modificarX,
    modificarY,
    modificarRelleno
];


const figuresServidor = JSON.parse(document.getElementById("drawingData").textContent);

export const figuresInicialsJson = JSON.stringify(figuresServidor);
export const figures = recuperarFigurasLocal(figuresServidor);
export const idsSeleccionados = new Set();

export const estadoEditor = {
    trazoActual: null,
    punteroActivo: null,
    figuraArrastrada: null,
    idFiguraSeleccionada: null,
    seguentId: figures.reduce((maxim, figura) => Math.max(maxim, figura.id ?? 0), 0) + 1
};
