const express = require("express");
const passport = require("../passport");
const prisma = require("../db");

const router = express.Router();
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

function publico(usuario) {
  const { id, nombre, correo, rol, usuario: nombreUsuario, contacto } = usuario;
  return { id, nombre, correo, rol, nombreUsuario, contacto };
}

// Google se usa para dos cosas (registrarse e iniciar sesión) y las dos vuelven por el mismo
// callback. Guardamos en la sesión cuál de las dos eligió el usuario para saber qué hacer al volver.
// Así no hace falta registrar otra URI de redirección en Google Cloud.
function elegirIntencion(intencion) {
  return (req, res, next) => {
    req.session.intencionGoogle = intencion;
    next();
  };
}

const opcionesGoogle = {
  scope: ["profile", "email"],
  prompt: "select_account",
  session: false,
};

// CU2, pasos 1 a 3: el usuario elige Google para registrarse y autoriza el acceso
router.get(
  "/auth/google/registro",
  elegirIntencion("registro"),
  passport.authenticate("google", opcionesGoogle),
);

// CU3 y CU5, pasos 1 a 3: el usuario elige Google para iniciar sesión y autoriza el acceso
router.get(
  "/auth/google/login",
  elegirIntencion("login"),
  passport.authenticate("google", opcionesGoogle),
);

// CU3 y CU5, pasos 4 y 5: valida que exista una cuenta asociada al perfil de Google e inicia la sesión
async function iniciarSesion(req, res, next, perfil) {
  // Se busca solo por el identificador de Google: el correo por sí solo no alcanza para identificar la cuenta
  const usuario = await prisma.usuario.findFirst({
    where: { proveedorRedSocial: "google", idRedSocial: perfil.id },
  });

  if (!usuario) {
    // A2: no existe una cuenta asociada a ese perfil, así que se ofrece registrarse
    return res.redirect(`${FRONTEND_URL}/login?error=cuenta-inexistente`);
  }

  // Paso 4: se inicia la sesión
  req.login(usuario, (errorLogin) => {
    if (errorLogin) return next(errorLogin);
    // Paso 5: se vuelve a la página principal. Si faltan datos de la cuenta, el inicio pide completarlos.
    res.redirect(`${FRONTEND_URL}/`);
  });
}

// Vuelta desde Google: la usan tanto el registro como el inicio de sesión.
// (La ruta se llama "registro" porque ese es el nombre registrado en Google Cloud y en los .env.)
router.get("/auth/google/registro/callback", (req, res, next) => {
  const intencion =
    req.session.intencionGoogle === "login" ? "login" : "registro";
  delete req.session.intencionGoogle;
  // Los errores vuelven a la pantalla desde la que el usuario empezó (/login o /registro)
  const pantalla = `${FRONTEND_URL}/${intencion}`;

  passport.authenticate("google", { session: false }, async (error, perfil) => {
    if (error) {
      console.error(error);
      return res.redirect(`${pantalla}?error=fallo`);
    }

    if (!perfil) {
      // El usuario canceló la autorización en Google
      const motivo =
        req.query.error === "access_denied" ? "cancelado" : "fallo";
      return res.redirect(`${pantalla}?error=${motivo}`);
    }

    try {
      if (intencion === "login") {
        return await iniciarSesion(req, res, next, perfil);
      }

      const correo = perfil.emails?.[0]?.value;
      if (!correo) {
        return res.redirect(`${FRONTEND_URL}/registro?error=fallo`);
      }

      const existente = await prisma.usuario.findFirst({
        where: {
          OR: [
            { proveedorRedSocial: "google", idRedSocial: perfil.id },
            { correo },
          ],
        },
      });

      if (existente) {
        // A1: ya existe una cuenta con ese perfil o correo
        return res.redirect(`${FRONTEND_URL}/registro?error=cuenta-existente`);
      }

      // Paso 4: recuperamos los datos básicos del perfil y creamos la cuenta
      const nuevo = await prisma.usuario.create({
        data: {
          nombre: perfil.displayName || correo.split("@")[0],
          correo,
          proveedorRedSocial: "google",
          idRedSocial: perfil.id,
        },
      });

      // Paso 6: inicio de sesión automático
      req.login(nuevo, (errorLogin) => {
        if (errorLogin) return next(errorLogin);
        // Paso 4 (CU2 HU2): faltan datos, así que se pasa al formulario para completarlos
        res.redirect(`${FRONTEND_URL}/completar-perfil`);
      });
    } catch (e) {
      if (e.code === "P2002") {
        // Alguien creó la misma cuenta en simultáneo
        return res.redirect(`${FRONTEND_URL}/registro?error=cuenta-existente`);
      }
      next(e);
    }
  })(req, res, next);
});

// Sesión actual: sirve para saber si el usuario quedó autenticado
router.get("/api/auth/me", async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.json({ usuario: null });
  }

  // El perfil está completo cuando tiene nombre de usuario, teléfono y dirección principal
  const direccion = await prisma.direccion.findFirst({
    where: { usuarioId: req.user.id, esPrincipal: true },
    select: { id: true },
  });
  const perfilCompleto = Boolean(
    req.user.usuario && req.user.contacto && direccion,
  );

  res.json({ usuario: { ...publico(req.user), perfilCompleto } });
});

router.post("/api/auth/logout", (req, res, next) => {
  req.logout((error) => {
    if (error) return next(error);
    req.session.destroy(() => {
      res.clearCookie("connect.sid");
      res.json({ ok: true });
    });
  });
});

module.exports = router;
