import { canvas, ctx, figures, idsSeleccionados } from "./estado.js";

export function pintarLienzo() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const figura of figures) {
        dibujarFigura(figura);
    }

    for (const figura of figures) {
        if (idsSeleccionados.has(figura.id)) {
            dibujarContornoSeleccion(figura);
        }
    }
}

function dibujarFigura(figura, contexto = ctx) {
    if (figura.tipus === "cercle") {
        dibujarCirculo(contexto, figura);
    } else if (figura.tipus === "cuadrado") {
        dibujarCuadrado(contexto, figura);
    } else if (figura.tipus === "triangulo") {
        dibujarTriangulo(contexto, figura);
    } else if (figura.tipus === "alzada") {
        dibujarManoAlzada(contexto, figura);
    }
}

function dibujarContornoSeleccion(figura) {
    const contorno = { ...figura, color: "#d0007a", omplert: false };

    if (figura.tipus === "alzada") {
        dibujarManoAlzada(ctx, contorno, 6);
        dibujarManoAlzada(ctx, figura);
        return;
    }

    ctx.save();
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    dibujarFigura(contorno);
    ctx.restore();
}

function dibujarCirculo(ctx, figura) {
    ctx.beginPath();
    ctx.arc(figura.x, figura.y, figura.mida, 0, 2 * Math.PI);
    aplicarAcabado(ctx, figura);
}

function dibujarCuadrado(ctx, figura) {
    const lado = figura.mida;

    ctx.beginPath();

    ctx.rect(
        figura.x - lado / 2,
        figura.y - lado / 2,
        lado,
        lado
    );

    aplicarAcabado(ctx, figura);
}

function dibujarTriangulo(ctx, figura) {
    ctx.beginPath();

    for (let i = 0; i < 3; i++) {
        const angulo = -Math.PI / 2 + i * 2 * Math.PI / 3;
        const x = figura.x + Math.cos(angulo) * figura.mida;
        const y = figura.y + Math.sin(angulo) * figura.mida;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    }

    ctx.closePath();
    aplicarAcabado(ctx, figura);
}

function aplicarAcabado(ctx, figura) {
    if (figura.omplert ?? true) {
        ctx.fillStyle = figura.color;
        ctx.fill();
    } else {
        ctx.strokeStyle = figura.color;
        ctx.stroke();
    }
}

export function dibujarManoAlzada(ctx, figura, ancho = 2) {
    if (figura.punts.length === 0) {
        return;
    }

    ctx.lineWidth = ancho;
    ctx.save();
    ctx.strokeStyle = figura.color;
    ctx.fillStyle = figura.color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();

    const primero = figura.punts[0];

    if (figura.punts.length === 1) {
        ctx.arc(
            figura.x + primero.x,
            figura.y + primero.y,
            1,
            0,
            Math.PI * 2
        );

        ctx.fill();
    } else {
        ctx.moveTo(figura.x + primero.x, figura.y + primero.y);

        for (let i = 1; i < figura.punts.length; i++) {
            const punto = figura.punts[i];
            ctx.lineTo(figura.x + punto.x, figura.y + punto.y);
        }

        ctx.stroke();
    }

    ctx.restore();
}

export function posicionEnCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const bordeX = canvas.clientLeft;
    const bordeY = canvas.clientTop;
    const anchoVisible = rect.width - 2 * bordeX;
    const altoVisible = rect.height - 2 * bordeY;

    return {
        x: (event.clientX - rect.left - bordeX) * canvas.width / anchoVisible,
        y: (event.clientY - rect.top - bordeY) * canvas.height / altoVisible
    };
}

export function crearMiniatura(figura) {
    const miniatura = document.createElement("canvas");
    miniatura.width = 36;
    miniatura.height = 36;
    miniatura.setAttribute("aria-hidden", "true");

    const contexto = miniatura.getContext("2d");
    let radio = figura.tipus === "cuadrado" ? figura.mida / 2 : figura.mida;
    radio = Math.max(3, radio);

    if (figura.tipus === "alzada") {
        for (const punto of figura.punts) {
            radio = Math.max(radio, Math.abs(punto.x), Math.abs(punto.y));
        }
    }

    const escala = 14 / radio;

    contexto.translate(18, 18);
    contexto.scale(escala, escala);
    contexto.translate(-figura.x, -figura.y);
    dibujarFigura(figura, contexto);

    return miniatura;
}

export function contienePunto(figura, x, y) {
    const dx = x - figura.x;
    const dy = y - figura.y;

    if (figura.tipus === "cercle") {
        return dx * dx + dy * dy <= figura.mida * figura.mida;
    }

    if (figura.tipus === "cuadrado") {
        const mitad = figura.mida / 2;

        return Math.abs(dx) <= mitad && Math.abs(dy) <= mitad;
    }

    if (figura.tipus === "triangulo") {
        ctx.beginPath();

        for (let i = 0; i < 3; i++) {
            const angulo = -Math.PI / 2 + i * 2 * Math.PI / 3;
            const verticeX = figura.x + Math.cos(angulo) * figura.mida;
            const verticeY = figura.y + Math.sin(angulo) * figura.mida;

            if (i === 0) {
                ctx.moveTo(verticeX, verticeY);
            } else {
                ctx.lineTo(verticeX, verticeY);
            }
        }

        ctx.closePath();

        return ctx.isPointInPath(x, y);
    }

    if (figura.tipus === "alzada") {
        if (figura.punts.length === 0) {
            return false;
        }

        const primero = figura.punts[0];
        const tolerancia = 6;

        if (figura.punts.length === 1) {
            const distancia = Math.hypot(
                x - (figura.x + primero.x),
                y - (figura.y + primero.y)
            );

            return distancia <= tolerancia;
        }

        ctx.save();

        ctx.lineWidth = tolerancia * 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.beginPath();

        ctx.moveTo(
            figura.x + primero.x,
            figura.y + primero.y
        );

        for (let i = 1; i < figura.punts.length; i++) {
            const punto = figura.punts[i];

            ctx.lineTo(
                figura.x + punto.x,
                figura.y + punto.y
            );
        }

        const seleccionado = ctx.isPointInStroke(x, y);

        ctx.restore();

        return seleccionado;
    }
}
