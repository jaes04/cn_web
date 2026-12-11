import { useState, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Lateral from "./componentes/Lateral.jsx";
import { Cargando, Fallo } from "./componentes/Estado.jsx";
import Panel from "./paginas/Panel.jsx";
import Atletas from "./paginas/Atletas.jsx";
import Grupos from "./paginas/Grupos.jsx";
import Asistencia from "./paginas/Asistencia.jsx";
import Noticias from "./paginas/Noticias.jsx";
import Acceso from "./paginas/Acceso.jsx";
import Restablecer from "./paginas/Restablecer.jsx";
import { RUTA_RESTABLECER } from "./restablecer.js";
import { esCuerpoTecnico } from "./dominio.js";
import { repo, modo } from "./api/index.js";

const sinAsistencia = { sesion: null, marcas: {} };

export default function App() {
  const { pathname } = useLocation();
  // Un dominio, un club: no se elige, se obtiene.
  const [club, setClub] = useState(null);
  // Sin sesión se ve la pantalla de acceso, esté en la ruta que esté.
  const [usuario, setUsuario] = useState(null);
  // Hasta saber si había una sesión abierta no se enseña el acceso.
  const [comprobando, setComprobando] = useState(true);
  const [fallo, setFallo] = useState(null);
  // La asistencia sin guardar vive aquí para que el panel y la lista cuenten lo mismo. Lleva el id
  // de su sesión: las marcas de una nunca se aplican a otra.
  const [asistencia, setAsistencia] = useState(sinAsistencia);

  const alSalir = () => {
    setUsuario(null);
    setAsistencia(sinAsistencia);
  };

  useEffect(() => {
    const dejarDeAvisar = repo.alCaducarSesion(alSalir);
    repo.obtenerClub().then(setClub).catch(setFallo);
    repo.restaurarSesion().then(setUsuario).catch(setFallo).finally(() => setComprobando(false));
    return dejarDeAvisar;
  }, []);

  useEffect(() => {
    if (club) document.title = modo === "demo" ? `${club.nombre} · Demostración` : club.nombre;
  }, [club]);

  if (fallo) {
    return <main className="principal"><Fallo error={fallo} /></main>;
  }

  if (!club || comprobando) {
    return <main className="principal"><Cargando que="el club" /></main>;
  }

  if (pathname === RUTA_RESTABLECER) {
    return <Restablecer club={club} />;
  }

  if (!usuario) {
    return <Acceso club={club} alEntrar={setUsuario} />;
  }

  // La API solo da estas pantallas al cuerpo técnico; a las familias, las noticias.
  const tecnico = esCuerpoTecnico(usuario);
  const salir = () => repo.cerrarSesion().finally(alSalir);

  return (
    <div className="app">
      <Lateral club={club} usuario={usuario} alSalir={salir} />
      <main className="principal">
        <Routes>
          {tecnico && (
            <>
              <Route path="/" element={<Panel asistencia={asistencia} />} />
              <Route path="/atletas" element={<Atletas usuario={usuario} />} />
              <Route path="/grupos" element={<Grupos />} />
              <Route path="/asistencia" element={<Asistencia asistencia={asistencia} setAsistencia={setAsistencia} />} />
            </>
          )}
          <Route path="/noticias" element={<Noticias club={club} />} />
          <Route path="*" element={<Navigate to={tecnico ? "/" : "/noticias"} replace />} />
        </Routes>
      </main>
    </div>
  );
}
