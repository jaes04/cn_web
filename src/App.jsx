import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Lateral from "./componentes/Lateral.jsx";
import { Cargando } from "./componentes/Estado.jsx";
import Panel from "./paginas/Panel.jsx";
import Atletas from "./paginas/Atletas.jsx";
import Grupos from "./paginas/Grupos.jsx";
import Asistencia from "./paginas/Asistencia.jsx";
import Noticias from "./paginas/Noticias.jsx";
import Acceso from "./paginas/Acceso.jsx";
import { repo } from "./api/index.js";

export default function App() {
  // Un dominio, un club: no se elige, se obtiene.
  const [club, setClub] = useState(null);
  // Sin sesión se ve la pantalla de acceso, esté en la ruta que esté.
  const [usuario, setUsuario] = useState(null);
  // La asistencia vive aquí para que el panel y la lista cuenten lo mismo.
  const [asistencia, setAsistencia] = useState({});

  useEffect(() => {
    repo.obtenerClub().then(setClub).catch(() => setClub(null));
    repo.obtenerAsistencia().then(setAsistencia).catch(() => setAsistencia({}));
  }, []);

  useEffect(() => {
    if (club) document.title = `${club.nombre} · Demostración`;
  }, [club]);

  if (!club) {
    return <main className="principal"><Cargando que="el club" /></main>;
  }

  if (!usuario) {
    return <Acceso club={club} alEntrar={setUsuario} />;
  }

  const salir = () => repo.cerrarSesion().finally(() => setUsuario(null));

  return (
    <div className="app">
      <Lateral club={club} usuario={usuario} alSalir={salir} />
      <main className="principal">
        <Routes>
          <Route path="/" element={<Panel asistencia={asistencia} />} />
          <Route path="/atletas" element={<Atletas usuario={usuario} />} />
          <Route path="/grupos" element={<Grupos />} />
          <Route path="/asistencia" element={<Asistencia asistencia={asistencia} setAsistencia={setAsistencia} />} />
          <Route path="/noticias" element={<Noticias club={club} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
