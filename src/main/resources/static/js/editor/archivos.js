import { canvas, estadoEditor, figures, idsSeleccionados } from "./estado.js";

function esFiguraImportable(figura) {
    return figura != null
        && Number.isSafeInteger(figura.id)
        && figura.id > 0
        && typeof figura.nom === "string"
        && ["cercle", "cuadrado", "triangulo", "alzada"].includes(figura.tipus)
        && typeof figura.color === "string"
        && typeof figura.omplert === "boolean"
        && [figura.x, figura.y, figura.mida].every(Number.isFinite)
        && figura.mida >= 0
        && Array.isArray(figura.punts)
        && figura.punts.every(punto =>
            punto != null && Number.isFinite(punto.x) && Number.isFinite(punto.y)
        );
}

const espacioSvg = "http://www.w3.org/2000/svg";

function crearElementoSvg(etiqueta, atributos) {
    const elemento = document.createElementNS(espacioSvg, etiqueta);

    for (const [nombre, valor] of Object.entries(atributos)) {
        elemento.setAttribute(nombre, valor);
    }

    return elemento;
}

function figuraASvg(figura) {
    const { tipo, x, y, mida } = {
        tipo: figura.tipus,
        x: figura.x,
        y: figura.y,
        mida: figura.mida
    };
    const color = /^#[\da-f]{6}$/i.test(figura.color) ? figura.color : "#000000";
    const estilo = (figura.omplert ?? true)
        ? { fill: color }
        : { fill: "none", stroke: color };

    if (tipo === "cercle") {
        return crearElementoSvg("circle", { cx: x, cy: y, r: mida, ...estilo });
    }

    if (tipo === "cuadrado") {
        return crearElementoSvg("rect", {
            x: x - mida / 2,
            y: y - mida / 2,
            width: mida,
            height: mida,
            ...estilo
        });
    }

    if (tipo === "triangulo") {
        const vertices = [];

        for (let i = 0; i < 3; i++) {
            const angulo = -Math.PI / 2 + i * 2 * Math.PI / 3;
            const px = x + Math.cos(angulo) * mida;
            const py = y + Math.sin(angulo) * mida;
            vertices.push(`${px},${py}`);
        }

        return crearElementoSvg("polygon", {
            points: vertices.join(" "),
            ...estilo
        });
    }

    if (tipo === "alzada" && figura.punts.length > 0) {
        if (figura.punts.length === 1) {
            const punto = figura.punts[0];
            return crearElementoSvg("circle", {
                cx: x + punto.x,
                cy: y + punto.y,
                r: 1,
                fill: color
            });
        }

        return crearElementoSvg("polyline", {
            points: figura.punts.map(punto => `${x + punto.x},${y + punto.y}`).join(" "),
            fill: "none",
            stroke: color,
            "stroke-width": 2,
            "stroke-linecap": "round",
            "stroke-linejoin": "round"
        });
    }

    return null;
}

function descargarArchivo(contenido, tipo, nombre) {
    const archivo = new Blob([contenido], { type: tipo });
    const url = URL.createObjectURL(archivo);

    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = nombre;

    document.body.append(enlace);
    enlace.click();
    enlace.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function iniciarArchivos({ pintarDibuix, registrarCambio, restaurarEstado }) {
    const archivoJson = document.getElementById("archivoJson");

    document.getElementById("importarJson").addEventListener("click", () => {
        archivoJson.click();
    });

    archivoJson.addEventListener("change", async () => {
        const archivo = archivoJson.files[0];
        archivoJson.value = "";

        if (!archivo) {
            return;
        }

        try {
            const dibujo = JSON.parse(await archivo.text());

            if (!Array.isArray(dibujo?.figures) ||
                !dibujo.figures.every(esFiguraImportable)) {
                throw new Error("El fitxer no conté figures vàlides.");
            }

            const idsImportados = new Set(dibujo.figures.map(figura => figura.id));

            if (idsImportados.size !== dibujo.figures.length) {
                throw new Error("Hi ha figures amb identificadors repetits.");
            }

            if (estadoEditor.punteroActivo !== null) {
                return;
            }

            const antes = JSON.stringify(figures);
            idsSeleccionados.clear();

            restaurarEstado(JSON.stringify(dibujo.figures));

            estadoEditor.seguentId = figures.reduce(
                (maximo, figura) => Math.max(maximo, figura.id),
                estadoEditor.seguentId - 1
            ) + 1;

            registrarCambio(antes, "Se han importado figuras desde JSON");
            pintarDibuix();
        } catch (error) {
            alert(`No s’ha pogut importar el JSON. ${error.message}`);
        }
    });

    document.getElementById("exportarSvg").addEventListener("click", () => {
        const svg = crearElementoSvg("svg", {
            width: canvas.width,
            height: canvas.height,
            viewBox: `0 0 ${canvas.width} ${canvas.height}`
        });

        for (const figura of figures) {
            const elemento = figuraASvg(figura);

            if (elemento) {
                svg.append(elemento);
            }
        }

        const contenido = new XMLSerializer().serializeToString(svg);
        descargarArchivo(contenido, "image/svg+xml", "dibuix.svg");
    });

    document.getElementById("exportarJson").addEventListener("click", () => {
        const dibujo = {
            amplada: canvas.width,
            alcada: canvas.height,
            figures: figures
        };

        const json = JSON.stringify(dibujo, null, 2);
        descargarArchivo(json, "application/json", "dibuix.json");
    });
}
