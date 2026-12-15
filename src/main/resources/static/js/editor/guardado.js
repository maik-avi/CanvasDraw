import { estadoEditor, figures, figuresInicialsJson } from "./estado.js";

export function iniciarGuardado() {
    document.getElementById("guardarDibuix").addEventListener("submit", () => {
        document.getElementById("drawing").value = JSON.stringify(figures);
    });

    const formularioAutoguardado = document.getElementById("guardarDibuix");

    const visibilidadInicial = document.getElementById("mostrar")?.value;

    setInterval(() => {
        if (estadoEditor.trazoActual !== null || estadoEditor.figuraArrastrada !== null) {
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
}
