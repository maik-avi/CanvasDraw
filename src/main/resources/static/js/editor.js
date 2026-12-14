const canvas = document.getElementById("canvasDibuix");
const ctx = canvas.getContext("2d");

const toolbar = document.getElementById("tool-bar");

const selectorModo = document.getElementById("modo-de-dibujo");
const selectorRellenado = document.getElementById("rellenado");

const llistaFigures = document.getElementById("llistaFigures");

let trazoActual = null;
let punteroActivo = null;

const figuresServidor = JSON.parse(
    document.getElementById("drawingData").textContent
);

const figuresInicialsJson = JSON.stringify(figuresServidor);

const figures = recuperarFigurasLocal(figuresServidor);

const selectorColor = document.getElementById("color-set");
const selectorMida = document.getElementById("mida");

const nombreFigura = document.getElementById("nombre-figura");
const modificarColor = document.getElementById("modificar-color");
const modificarMida = document.getElementById("modificar-mida");
const modificarX = document.getElementById("posicion-editable-X");
const modificarY = document.getElementById("posicion-editable-Y");
const modificarRelleno = document.getElementById("modificar-relleno");

let figuraArrastrada = null;
let origenArrastre = null;
let posicionesIniciales = [];

const camposEdicion = [
    modificarColor,
    modificarMida,
    modificarX,
    modificarY,
    modificarRelleno
];

let idFiguraSeleccionada = null;
const idsSeleccionados = new Set();

function seleccionarFigura(id, conShift) {
    if (!conShift) {
        idsSeleccionados.clear();
    }

    if (idsSeleccionados.has(id)) {
        idsSeleccionados.delete(id);
    } else {
        idsSeleccionados.add(id);
    }

    modificarColor.disabled = idsSeleccionados.size === 0;
    pintarDibuix();
}

const listaHistorial = document.getElementById("historialCambios");
const historialCambios = [];

const cambiosDeshacer = [];
const cambiosRehacer = [];
const limiteCambios = 6;

let estadoAntesArrastre = null;

let seguentId = figures.reduce(
    (maxim, figura) => Math.max(maxim, figura.id ?? 0),
    0
) + 1;

function pintarDibuix() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const figura of figures) {
        dibujarFigura(figura);
    }

    for (const figura of figures) {
        if (idsSeleccionados.has(figura.id)) {
            dibujarContornoSeleccion(figura);
        }
    }

    actualizarLista();

    document.getElementById("deshacer").disabled =
        cambiosDeshacer.length === 0;

    document.getElementById("rehacer").disabled =
        cambiosRehacer.length === 0;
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

document.getElementById("guardarDibuix").addEventListener("submit", () => {
    document.getElementById("drawing").value = JSON.stringify(figures);
});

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

function dibujarManoAlzada(ctx, figura, ancho = 2) {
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

function posicionEnCanvas(event) {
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

function crearMiniatura(figura) {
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

let idCapaArrastrada = null;

function actualizarLista() {
    llistaFigures.replaceChildren();

    for (const figura of figures) {
        const item = document.createElement("li");
        item.classList.toggle("figura-seleccionada", idsSeleccionados.has(figura.id));

        const nombre = document.createElement("span");
        nombre.textContent = figura.nom + figura.id;

        nombre.draggable = true;

        nombre.addEventListener("dragstart", (event) => {
            idCapaArrastrada = figura.id;
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", String(figura.id));
        });

        nombre.addEventListener("dragend", () => {
            idCapaArrastrada = null;
        })

        item.addEventListener("dragover", (event) => {
            if (idCapaArrastrada !== null && idCapaArrastrada !== figura.id) {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
            }
        });

        item.addEventListener("drop", (event) => {
            if (idCapaArrastrada === null || idCapaArrastrada === figura.id) {
                return;
            }

            event.preventDefault();

            const desde = figures.findIndex(actual => actual.id === idCapaArrastrada);
            const hasta = figures.findIndex(actual => actual.id === figura.id);
            idCapaArrastrada = null;

            if (desde === -1 || hasta === -1) {
                return;
            }

            const antes = JSON.stringify(figures);
            const [figuraMovida] = figures.splice(desde, 1);
            figures.splice(hasta, 0, figuraMovida);

            registrarCambio(antes, "Se ha cambiado el orden de las capas");
            pintarDibuix();
        });

        const botonEditar = document.createElement("button");
        botonEditar.type = "button";
        botonEditar.textContent = "Editar";

        botonEditar.setAttribute(
            "aria-pressed",
            String(idsSeleccionados.has(figura.id)));

        botonEditar.addEventListener("click", (event) => {
            seleccionarFigura(figura.id, event.shiftKey);

            if (!event.shiftKey) {
                ponerInformacionParaEditar(figura.id);
            }
        });

        const botonEliminar = document.createElement("button");
        botonEliminar.type = "button";
        botonEliminar.textContent = "Eliminar";

        botonEliminar.addEventListener("click", () => {
            const indice = figures.findIndex(
                actual => actual.id === figura.id
            );

            const antes = JSON.stringify(figures);

            if (idFiguraSeleccionada === figura.id) {
                idFiguraSeleccionada = null;
                nombreFigura.textContent = "";

                for (const campo of camposEdicion) {
                    campo.disabled = true;
                }
            }

            if (indice !== -1) {
                figures.splice(indice, 1);

                registrarCambio(
                    antes,
                    `Se ha eliminado la figura: ${figura.nom} ${figura.id}`
                );

                pintarDibuix();
            }
        });

        item.append(crearMiniatura(figura), nombre, botonEditar, botonEliminar);
        llistaFigures.append(item);
    }
}

for (const campo of camposEdicion) {
    campo.addEventListener("input", (event) => {
        if (campo.dataset.estadoAnterior === undefined) {
            campo.dataset.estadoAnterior = JSON.stringify(figures);
        }

        actualizarFigura(event);
    });

    campo.addEventListener("change", () => terminarEdicion(campo));
    campo.addEventListener("blur", () => terminarEdicion(campo));
}

function terminarEdicion(campo) {
    const antes = campo.dataset.estadoAnterior;
    const parametro = campo.dataset.parametroModificado;

    delete campo.dataset.estadoAnterior;
    delete campo.dataset.parametroModificado;

    if (campo === modificarColor) {
        if (antes !== undefined && parametro === "color") {
            registrarCambio(antes, "Se ha cambiado el color de la selección");
        }
        return;
    }

    const figura = figures.find(
        actual => actual.id === idFiguraSeleccionada
    );

    if (antes !== undefined && parametro && figura) {
        registrarCambio(
            antes,
            `Se ha modificado ${parametro} de ${figura.nom} ${figura.id}`
        );

        pintarDibuix();
    }
}

function ponerInformacionParaEditar(id) {
    for (const campo of camposEdicion) {
        terminarEdicion(campo);
    }

    const figura = figures.find(actual => actual.id === id);

    if (!figura) {
        return;
    }

    idFiguraSeleccionada = id;

    nombreFigura.textContent = `${figura.nom} ${figura.id}`;
    modificarColor.value = figura.color;
    modificarMida.value = figura.mida;
    modificarX.value = figura.x;
    modificarY.value = figura.y;
    modificarRelleno.value = String(figura.omplert ?? true);

    modificarColor.disabled = false;
    modificarX.disabled = false;
    modificarY.disabled = false;

    modificarRelleno.disabled = figura.tipus === "alzada";
    modificarMida.disabled = figura.tipus === "alzada";
}

function contienePunto(figura, x, y) {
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

function actualizarFigura(event) {

    const campo = event.currentTarget;

    if (campo === modificarColor) {
    for (const figura of figures) {
        if (idsSeleccionados.has(figura.id)) {
            figura.color = campo.value;
        }
    }

    campo.dataset.parametroModificado = "color";
    guardarFigurasLocal(figures);
    pintarDibuix();
    return;
}

    const figura = figures.find(
        actual => actual.id === idFiguraSeleccionada
    );

    if (!figura) {
        return;
    }

    let parametroModificado = "";

    if (campo === modificarRelleno) {
        figura.omplert = campo.value === "true";
        parametroModificado = "relleno";
    } else {
        if (campo.value.trim() === "" || !campo.checkValidity()) {
            return;
        }

        const valor = Number(campo.value);

        if (!Number.isFinite(valor)) {
            return;
        }

        if (campo === modificarMida) {
            figura.mida = valor;
            parametroModificado = "tamaño";
        } else if (campo === modificarX) {
            figura.x = valor;
            parametroModificado = "posición X";
        } else if (campo === modificarY) {
            figura.y = valor;
            parametroModificado = "posición Y";
        }
    }

    if (parametroModificado !== "") {
        campo.dataset.parametroModificado = parametroModificado;
    }

    guardarFigurasLocal(figures);

    pintarDibuix();
}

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

    idFiguraSeleccionada = null;
    nombreFigura.textContent = "Ninguna seleccionada";

    for (const campo of camposEdicion) {
        campo.disabled = true;

        delete campo.dataset.estadoAnterior;
        delete campo.dataset.parametroModificado;
    }

    pintarDibuix();
}

function deshacer() {
    if (punteroActivo !== null) {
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
    if (punteroActivo !== null) {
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
        siguienteId: seguentId,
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

    seguentId = Math.max(seguentId, estado.siguienteId);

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

selectorColor.addEventListener("change", () => {
    recordarColor(selectorColor.value);
});

function guardarConfiguracionEditor() {
    guardarConfiguracionLocal({
        modo: selectorModo.value,
        color: selectorColor.value,
        mida: selectorMida.value,
        relleno: selectorRellenado.value,
        coloresRecientes: coloresRecientes
    });
}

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

        if (punteroActivo !== null) {
            return;
        }

        const antes = JSON.stringify(figures);
        idsSeleccionados.clear();

        restaurarEstado(JSON.stringify(dibujo.figures));

        seguentId = figures.reduce(
            (maximo, figura) => Math.max(maximo, figura.id),
            seguentId - 1
        ) + 1;

        registrarCambio(antes, "Se han importado figuras desde JSON");
        pintarDibuix();
    } catch (error) {
        alert(`No s’ha pogut importar el JSON. ${error.message}`);
    }
});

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

document.getElementById("exportarJson").addEventListener("click", () => {
    const dibujo = {
        amplada: canvas.width,
        alcada: canvas.height,
        figures: figures
    };

    const json = JSON.stringify(dibujo, null, 2);
    descargarArchivo(json, "application/json", "dibuix.json");
});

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

const herramientas = [
    selectorModo,
    selectorColor,
    selectorMida,
    selectorRellenado
];

for (const herramienta of herramientas) {
    herramienta.addEventListener("input", guardarConfiguracionEditor);
}

document.getElementById("eliminarTodas").addEventListener("click", () => {
    const antes = JSON.stringify(figures);

    figures.splice(0, figures.length);

    registrarCambio(
        antes,
        "Se han eliminado todas las figuras"
    );

    idFiguraSeleccionada = null;
    nombreFigura.textContent = "";

    for (const campo of camposEdicion) {
        campo.disabled = true;
    }

    pintarDibuix();
});

function eliminarSeleccion() {
    if (idsSeleccionados.size === 0 || punteroActivo !== null) {
        return;
    }

    const antes = JSON.stringify(figures);

    for (let i = figures.length - 1; i >= 0; i--) {
        if (idsSeleccionados.has(figures[i].id)) {
            figures.splice(i, 1);
        }
    }

    idsSeleccionados.clear();
    idFiguraSeleccionada = null;
    nombreFigura.textContent = "Ninguna seleccionada";

    for (const campo of camposEdicion) {
        campo.disabled = true;
    }

    registrarCambio(antes, "Se han eliminado las figuras seleccionadas");
    pintarDibuix();
}

document.getElementById("eliminarSeleccion").addEventListener("click", eliminarSeleccion);

document.getElementById("recortarFiguras").addEventListener("click", () => {
        if (copiarSeleccion()) {
            eliminarSeleccion();
        }
});

let figurasCopiadas = [];

const botonPegar = document.getElementById("pegarFiguras");

function copiarSeleccion() {
    const seleccion = figures.filter(figura => idsSeleccionados.has(figura.id));

    if (seleccion.length === 0 || punteroActivo !== null) {
        return false;
    }

    figurasCopiadas = structuredClone(seleccion);
    botonPegar.disabled = false;
    return true;
}

document.getElementById("copiarFiguras").addEventListener("click", copiarSeleccion);

function insertarCopias(origen, accion) {
    if (origen.length === 0 || punteroActivo !== null) {
        return;
    }

    const antes = JSON.stringify(figures);
    const copias = structuredClone(origen);

    for (const figura of copias) {
        figura.id = seguentId++;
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

                figuraArrastrada = figura;
                ponerInformacionParaEditar(figura.id);
                estadoAntesArrastre = JSON.stringify(figures);

                origenArrastre = posicion;
                posicionesIniciales = figures
                    .filter(actual => idsSeleccionados.has(actual.id))
                    .map(actual => ({ figura: actual, x: actual.x, y: actual.y }));

                punteroActivo = event.pointerId;

                canvas.setPointerCapture(event.pointerId);
                break;
            }
        }

        return;
    }

    if (selectorModo.value !== "alzada"
            || event.button !== 0
            || trazoActual !== null) {
        return;
    }

    const posicion = posicionEnCanvas(event);

    trazoActual = {
        id: seguentId++,
        nom: "Trazo a mano alzada",
        tipus: "alzada",
        color: selectorColor.value,
        omplert: false,
        x: posicion.x,
        y: posicion.y,
        mida: 0,
        punts: [{x: 0, y: 0}]
    };

    punteroActivo = event.pointerId;

    canvas.setPointerCapture(event.pointerId);

    pintarDibuix();
    dibujarManoAlzada(ctx, trazoActual);
});

canvas.addEventListener("pointermove", (event) => {
    if (event.pointerId !== punteroActivo) {
        return;
    }

    if (figuraArrastrada !== null) {
        const posicion = posicionEnCanvas(event);

        const dx = posicion.x - origenArrastre.x;
        const dy = posicion.y - origenArrastre.y;

        for (const inicial of posicionesIniciales) {
            inicial.figura.x = inicial.x + dx;
            inicial.figura.y = inicial.y + dy;
        }

        modificarX.value = figuraArrastrada.x;
        modificarY.value = figuraArrastrada.y;

        pintarDibuix();
        return;
    }

    if (trazoActual === null || event.pointerId !== punteroActivo) {
        return;
    }

    const posicion = posicionEnCanvas(event);

    trazoActual.punts.push({
        x: posicion.x - trazoActual.x,
        y: posicion.y - trazoActual.y
    });

    pintarDibuix();
    dibujarManoAlzada(ctx, trazoActual);
});

canvas.addEventListener("pointerup", (event) => {
    if (event.pointerId !== punteroActivo) {
        return;
    }

    if (figuraArrastrada !== null) {
        registrarCambio(
            estadoAntesArrastre,
                `Figuras movidas: ${posicionesIniciales.length}`
        );

        figuraArrastrada = null;
        origenArrastre = null;
        posicionesIniciales = [];
        punteroActivo = null;

        pintarDibuix();
        return;
    }

    if (trazoActual === null || event.pointerId !== punteroActivo) {
        return;
    }

    const posicion = posicionEnCanvas(event);
    const ultimo = trazoActual.punts[trazoActual.punts.length - 1];

    const finalX = posicion.x - trazoActual.x;
    const finalY = posicion.y - trazoActual.y;

    if (ultimo.x !== finalX || ultimo.y !== finalY) {
        trazoActual.punts.push({
            x: finalX,
            y: finalY
        });
    }

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const punto of trazoActual.punts) {
        minX = Math.min(minX, punto.x);
        maxX = Math.max(maxX, punto.x);
        minY = Math.min(minY, punto.y);
        maxY = Math.max(maxY, punto.y);
    }

    const centroX = (minX + maxX) / 2;
    const centroY = (minY + maxY) / 2;

    trazoActual.x += centroX;
    trazoActual.y += centroY;

    for (const punto of trazoActual.punts) {
        punto.x -= centroX;
        punto.y -= centroY;
    }

    const antes = JSON.stringify(figures);

    figures.push(trazoActual);

    registrarCambio(
        antes,
        `Se ha creado la figura: ${trazoActual.nom} ${trazoActual.id}`
    );

    trazoActual = null;
    punteroActivo = null;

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
        id: seguentId++,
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

const ayudaAtajos = document.getElementById("ayudaAtajos");

document.addEventListener("keydown", (event) => {
    const campo = event.target;

    if (campo.matches("input, textarea, select") || campo.isContentEditable) {
        return;
    }

    if (ayudaAtajos.open || punteroActivo !== null || event.altKey) {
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

        const figuraEditada = seleccion.find(figura => figura.id === idFiguraSeleccionada);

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

recuperarConfiguracionEditor();
pintarColoresRecientes();
recuperarHistorialEditor();
pintarDibuix();

const formularioAutoguardado = document.getElementById("guardarDibuix");

const visibilidadInicial = document.getElementById("mostrar")?.value;

setInterval(() => {
    if (trazoActual !== null || figuraArrastrada !== null) {
        return;
    }

    const figuresActualsJson = JSON.stringify(figures);

    const visibilidadActual =
        document.getElementById("mostrar")?.value;

    const hayCambios =
        figuresActualsJson !== figuresInicialsJson ||
        visibilidadActual !== visibilidadInicial;

    if (!hayCambios) {
        return;
    }

    formularioAutoguardado.requestSubmit();
}, 60000);