const {
    lista_avisos_sistema,
    lista_avisos_sistema_leidos,
    marcar_aviso_sistema_leido,
    insertar_aviso_sistema,
    anular_aviso_sistema,
} = require("../../app/controllers/admon/avisos/avisos_sistema");

// Avisos en pantalla (PLAN-NOTIFICACIONES-2026-12, fase 2). Bajo /api/appweb:
// pasan por authenticateToken y el usuario sale de req.user. Los vigentes
// para erp-nextjs están en route_publicas.js (secreto compartido).
module.exports.route_avisos_sistema = (app) => {
    app.get("/avisos-sistema-leidos", (req, res) => {
        lista_avisos_sistema_leidos(req.user)
            .then((i) => res.apiResponse(i))
            .catch((e) => res.apiResponse(undefined, e.message, 422));
    });

    app.post("/marcar-aviso-sistema-leido", (req, res) => {
        marcar_aviso_sistema_leido(req.body, req.user)
            .then((i) => res.apiResponse(i))
            .catch((e) => res.apiResponse(undefined, e.message, 422));
    });

    app.get("/lista-avisos-sistema", (req, res) => {
        lista_avisos_sistema(req.user)
            .then((i) => res.apiResponse(i))
            .catch((e) => res.apiResponse(undefined, e.message, 422));
    });

    app.post("/insertar-aviso-sistema", (req, res) => {
        insertar_aviso_sistema(req.body, req.user)
            .then((i) => res.apiResponse(i))
            .catch((e) => res.apiResponse(undefined, e.message, 422));
    });

    app.post("/anular-aviso-sistema", (req, res) => {
        anular_aviso_sistema(req.body, req.user)
            .then((i) => res.apiResponse(i))
            .catch((e) => res.apiResponse(undefined, e.message, 422));
    });
};
