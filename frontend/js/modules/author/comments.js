import { requireAuth } from "../../session/auth-guard.js";
import { CommentsTable } from "../../components/comments-table.js";

/* Inicializar pantalla de comentarios del autor */
async function inicializarComentarios() {
    const usuario = await requireAuth("autor");

    if (!usuario) return;

    new CommentsTable({
        rutaConsulta: "/me/comments",
        rutaModeracion: "/comments",
        limite: 20
    });
}

inicializarComentarios();
