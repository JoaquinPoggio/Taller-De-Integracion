// Corta la petición si el usuario no es administrador. Se usa después de requiereSesion.
function requiereAdmin(req, res, next) {
  if (req.user.rol !== "ADMINISTRADOR") {
    return res.status(403).json({ error: "No tenés permisos de administrador." });
  }
  next();
}

module.exports = requiereAdmin;