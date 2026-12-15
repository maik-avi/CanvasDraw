import {
    canvas, ctx, estadoEditor, figures, idsSeleccionados, modificarX, modificarY,
    selectorColor, selectorMida, selectorModo, selectorRellenado
} from "./estado.js";
import { guardarConfiguracionEditor } from "./colores.js";
import { contienePunto, dibujarManoAlzada, posicionEnCanvas } from "./lienzo.js";

export function iniciarInteraccionLienzo({ pintarDibuix, registrarCambio, seleccionarFigura, ponerInformacionParaEditar }) {
    let origenArrastre = null;
    let posicionesIniciales = [];

    let estadoAntesArrastre = null;

    canvas.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) {
            return;
        }

        if (selectorModo.value === "comptagotes") {
        const posicion = posicionEnCanvas(event);

            for (let i = figures.length - 1; i >= 0; i--) {
                const figura = figures[i];

                if (contienePunto(figura, posicion.x, posicion.y)) {
                    selectorColor.value = figura.color;
                    guardarConfiguracionEditor();
                    break;
                }
            }

            return;
        }

        if (selectorModo.value === "seleccionar") {
            const posicion = posicionEnCanvas(event);

            for (let i = figures.length - 1; i >= 0; i--) {
                const figura = figures[i];

                if (contienePunto(figura, posicion.x, posicion.y)) {
                    if (event.shiftKey) {
                        seleccionarFigura(figura.id, true);
                        return;
                    }

                    if (!idsSeleccionados.has(figura.id)) {
                        seleccionarFigura(figura.id, false);
                    }

                    estadoEditor.figuraArrastrada = figura;
                    ponerInformacionParaEditar(figura.id);
                    estadoAntesArrastre = JSON.stringify(figures);

                    origenArrastre = posicion;
                    posicionesIniciales = figures
                        .filter(actual => idsSeleccionados.has(actual.id))
                        .map(actual => ({ figura: actual, x: actual.x, y: actual.y }));

                    estadoEditor.punteroActivo = event.pointerId;

                    canvas.setPointerCapture(event.pointerId);
                    break;
                }
            }

            return;
        }

        if (selectorModo.value !== "alzada"
                || event.button !== 0
                || estadoEditor.trazoActual !== null) {
            return;
        }

        const posicion = posicionEnCanvas(event);

        estadoEditor.trazoActual = {
            id: estadoEditor.seguentId++,
            nom: "Trazo a mano alzada",
            tipus: "alzada",
            color: selectorColor.value,
            omplert: false,
            x: posicion.x,
            y: posicion.y,
            mida: 0,
            punts: [{x: 0, y: 0}]
        };

        estadoEditor.punteroActivo = event.pointerId;

        canvas.setPointerCapture(event.pointerId);

        pintarDibuix();
        dibujarManoAlzada(ctx, estadoEditor.trazoActual);
    });

    canvas.addEventListener("pointermove", (event) => {
        if (event.pointerId !== estadoEditor.punteroActivo) {
            return;
        }

        if (estadoEditor.figuraArrastrada !== null) {
            const posicion = posicionEnCanvas(event);

            const dx = posicion.x - origenArrastre.x;
            const dy = posicion.y - origenArrastre.y;

            for (const inicial of posicionesIniciales) {
                inicial.figura.x = inicial.x + dx;
                inicial.figura.y = inicial.y + dy;
            }

            modificarX.value = estadoEditor.figuraArrastrada.x;
            modificarY.value = estadoEditor.figuraArrastrada.y;

            pintarDibuix();
            return;
        }

        if (estadoEditor.trazoActual === null || event.pointerId !== estadoEditor.punteroActivo) {
            return;
        }

        const posicion = posicionEnCanvas(event);

        estadoEditor.trazoActual.punts.push({
            x: posicion.x - estadoEditor.trazoActual.x,
            y: posicion.y - estadoEditor.trazoActual.y
        });

        pintarDibuix();
        dibujarManoAlzada(ctx, estadoEditor.trazoActual);
    });

    canvas.addEventListener("pointerup", (event) => {
        if (event.pointerId !== estadoEditor.punteroActivo) {
            return;
        }

        if (estadoEditor.figuraArrastrada !== null) {
            registrarCambio(
                estadoAntesArrastre,
                    `Figuras movidas: ${posicionesIniciales.length}`
            );

            estadoEditor.figuraArrastrada = null;
            origenArrastre = null;
            posicionesIniciales = [];
            estadoEditor.punteroActivo = null;

            pintarDibuix();
            return;
        }

        if (estadoEditor.trazoActual === null || event.pointerId !== estadoEditor.punteroActivo) {
            return;
        }

        const posicion = posicionEnCanvas(event);
        const ultimo = estadoEditor.trazoActual.punts[estadoEditor.trazoActual.punts.length - 1];

        const finalX = posicion.x - estadoEditor.trazoActual.x;
        const finalY = posicion.y - estadoEditor.trazoActual.y;

        if (ultimo.x !== finalX || ultimo.y !== finalY) {
            estadoEditor.trazoActual.punts.push({
                x: finalX,
                y: finalY
            });
        }

        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;

        for (const punto of estadoEditor.trazoActual.punts) {
            minX = Math.min(minX, punto.x);
            maxX = Math.max(maxX, punto.x);
            minY = Math.min(minY, punto.y);
            maxY = Math.max(maxY, punto.y);
        }

        const centroX = (minX + maxX) / 2;
        const centroY = (minY + maxY) / 2;

        estadoEditor.trazoActual.x += centroX;
        estadoEditor.trazoActual.y += centroY;

        for (const punto of estadoEditor.trazoActual.punts) {
            punto.x -= centroX;
            punto.y -= centroY;
        }

        const antes = JSON.stringify(figures);

        figures.push(estadoEditor.trazoActual);

        registrarCambio(
            antes,
            `Se ha creado la figura: ${estadoEditor.trazoActual.nom} ${estadoEditor.trazoActual.id}`
        );

        estadoEditor.trazoActual = null;
        estadoEditor.punteroActivo = null;

        pintarDibuix();
    });

    canvas.addEventListener("click", (event) => {
        const tipus = selectorModo.value;

        const nombresFiguras = {
            cercle: "Cercle",
            cuadrado: "Cuadrado",
            triangulo: "Triángulo",
            alzada: "Trazo a mano alzada",
            estrella7: "Estrella de 7 puntas"
        };

        if (!["cercle", "cuadrado", "triangulo"].includes(tipus)) {
            return;
        }

        const midaSeleccionada = Number(selectorMida.value);

        if (!Number.isFinite(midaSeleccionada)
                || midaSeleccionada < 1
                || midaSeleccionada > 100) {
            return;
        }

        const { x, y } = posicionEnCanvas(event);
    
        const nuevaFigura = {
            id: estadoEditor.seguentId++,
            nom: nombresFiguras[tipus],
            tipus,
            color: selectorColor.value,
            omplert: selectorRellenado.value === "si-rellenado",
            x,
            y,
            mida: midaSeleccionada,
            punts: []
        };

        const antes = JSON.stringify(figures);

        figures.push(nuevaFigura);

        registrarCambio(
            antes,
            `Se ha creado la figura: ${nuevaFigura.nom} ${nuevaFigura.id}`
        );

        pintarDibuix();
    });
}
