const { Router } = require("express");
const { pipeline } = require("node:stream/promises");
const { ErrorVideo, listarIngresos, crearSesion, buscarClientesVideo, buscarPasesVideo } = require("../../app/controllers/video_ingresos/ingresos");
const { playlist, verificar, descifrarRef } = require("../../app/controllers/video_ingresos/playback");
const { recursoVideo, pedirVideo, pedirClave } = require("../../app/config/helpers/verkadaClient");

function errorApi(error, res, operacion) {
    if (error instanceof ErrorVideo) {
        return res.apiResponse({
            success: false, cod_mensaje: error.codigo, mensaje: error.message, motivo: error.motivo,
        }, error.message, error.status);
    }
    console.error("Video de ingresos", operacion, error?.code ?? error?.name);
    return res.apiResponse({ success: false, cod_mensaje: 1099, mensaje: "No se pudo consultar el video de ingresos" },
        "No se pudo consultar el video de ingresos", 500);
}

function AppCloudRoutesVideoIngresos(app) {
    app.get("/listar-ingresos-video", async (req, res) => {
        res.set("Cache-Control", "no-store");
        try {
            res.apiResponse(await listarIngresos(req.user, req.query));
        } catch (error) {
            errorApi(error, res, "listar");
        }
    });
    for (const [ruta, buscar] of [
        ["/buscar-clientes-video-ingresos", buscarClientesVideo],
        ["/buscar-pases-video-ingresos", buscarPasesVideo],
    ]) {
        app.get(ruta, async (req, res) => {
            res.set("Cache-Control", "no-store");
            try {
                res.apiResponse(await buscar(req.user, req.query));
            } catch (error) {
                errorApi(error, res, ruta);
            }
        });
    }
    app.post("/crear-sesion-video", async (req, res) => {
        res.set("Cache-Control", "no-store");
        try {
            const sesion = await crearSesion(req.user, req.body, req.ip);
            res.locals.redactApiResponse = true;
            res.apiResponse(sesion);
        } catch (error) {
            errorApi(error, res, "crear sesión");
        }
    });
}

function playbackRouter() {
    const router = Router();
    router.use("/:token", (req, res, next) => {
        res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
        try {
            res.locals.playback = verificar(req.params.token);
        } catch (error) {
            return res.status(error.name === "TokenExpiredError" ? 401 : 403).end();
        }
        next();
    });
    router.head("/:token/index.m3u8", (_req, res) => res.status(200).end());
    router.get("/:token/index.m3u8", async (req, res) => {
        try {
            const manifest = await playlist(res.locals.playback, req.params.token);
            res.type("application/vnd.apple.mpegurl").send(manifest);
        } catch {
            res.status(502).end();
        }
    });
    router.get("/:token/seg/:ref", async (req, res) => {
        let resource;
        try {
            const url = descifrarRef(req.params.ref, req.params.token);
            resource = recursoVideo(url, undefined, res.locals.playback);
        } catch {
            return res.status(403).end();
        }
        const descarga = new AbortController();
        res.once("close", () => {
            if (!res.writableFinished) descarga.abort();
        });
        try {
            const extension = resource.pathname.split(".").pop();
            if (extension === "key") {
                const clave = await pedirClave(resource, res.locals.playback.live);
                if (descarga.signal.aborted) return;
                return res.type("application/octet-stream").send(clave);
            }
            const range = req.get("range");
            const result = await pedirVideo(
                resource, /^bytes=\d+-\d*$/.test(range) ? { Range: range } : undefined,
                descarga.signal, res.locals.playback.live,
            );
            if (descarga.signal.aborted) {
                await result.body?.cancel().catch(() => {});
                return;
            }
            if (!result.ok || !result.body) {
                await result.body?.cancel();
                if (result.status === 429) {
                    res.set("Retry-After", result.headers.get("retry-after") || "1");
                    return res.status(503).end();
                }
                return res.status(502).end();
            }
            const types = { ts: "video/mp2t", mp4: "video/mp4", m4s: "video/mp4" };
            res.status(result.status).type(types[extension] || "application/octet-stream");
            for (const key of ["content-range", "accept-ranges"]) {
                if (result.headers.has(key)) res.set(key, result.headers.get(key));
            }
            await pipeline(result.body, res, { signal: descarga.signal });
        } catch (error) {
            if (res.headersSent || res.destroyed) return;
            if (error.status === 429) {
                res.set("Retry-After", String(Math.ceil(error.retryAfterMs / 1000)));
                return res.status(503).end();
            }
            res.status(502).end();
        }
    });
    router.use((_req, res) => res.status(404).end());
    return router;
}

module.exports = { AppCloudRoutesVideoIngresos, playbackRouter };
