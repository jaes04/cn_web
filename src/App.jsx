import { useState, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Lateral from "./componentes/Lateral.jsx";
import { Cargando, Fallo } from "./componentes/Estado.jsx";
import Panel from "./paginas/Panel.jsx";
import Atletas from "./paginas/Atletas.jsx";
import Grupos from "./paginas/Grupos.jsx";
import Asistencia from "./paginas/Asistencia.jsx";
import Noticias from "./paginas/Noticias.jsx";
import Calendario from "./paginas/Calendario.jsx";
import Informes from "./paginas/Informes.jsx";
import Familia from "./paginas/Familia.jsx";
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
  // Temporadas del cuerpo técnico (null hasta cargarlas) y la que se está mirando.
  const [temporadas, setTemporadas] = useState(null);
  const [temporada, setTemporada] = useState(null);

  const alSalir = () => {
    setUsuario(null);
    setAsistencia(sinAsistencia);
    setTemporadas(null);
    setTemporada(null);
  };

  const elegirTemporada = (id) => {
    repo.elegirTemporada(id);
    setTemporada(id);
  };

  // Al entrar se mira la activa. Las familias no tienen temporadas: la API se las niega.
  useEffect(() => {
    if (!esCuerpoTecnico(usuario)) return;
    repo.listarTemporadas()
      .then((lista) => {
        setTemporadas(lista);
        const elegida = lista.find((t) => t.activa) ?? lista[0];
        if (elegida) elegirTemporada(elegida.id);
      })
      .catch(() => setTemporadas([]));
  }, [usuario]);

  const refrescarTemporadas = () => repo.listarTemporadas().then(setTemporadas);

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

  // La API solo da estas pantallas al cuerpo técnico; a las familias, las noticias y su zona.
  const tecnico = esCuerpoTecnico(usuario);
  const salir = () => repo.cerrarSesion().finally(alSalir);

  if (tecnico && !temporadas) {
    return <main className="principal"><Cargando que="las temporadas" /></main>;
  }

  const datosTemporada = temporadas?.find((t) => t.id === temporada) ?? null;

  return (
    <div className="app">
      <Lateral club={club} usuario={usuario} alSalir={salir} temporadas={temporadas} temporada={temporada} alElegirTemporada={elegirTemporada} />
      {/* Al cambiar de temporada cada pantalla vuelve a cargar sus datos. */}
      <main className="principal" key={temporada ?? "sin-temporada"}>
        <Routes>
          {tecnico && (
            <>
              <Route path="/" element={<Panel asistencia={asistencia} />} />
              <Route path="/atletas" element={<Atletas usuario={usuario} />} />
              <Route
                path="/grupos"
                element={<Grupos usuario={usuario} temporada={datosTemporada} temporadas={temporadas} alCambiarTemporadas={refrescarTemporadas} />}
              />
              <Route path="/asistencia" element={<Asistencia asistencia={asistencia} setAsistencia={setAsistencia} />} />
              <Route path="/calendario" element={<Calendario usuario={usuario} temporada={datosTemporada} />} />
              <Route path="/informes" element={<Informes temporada={datosTemporada} />} />
            </>
          )}
          <Route path="/familia" element={<Familia />} />
          <Route path="/noticias" element={<Noticias club={club} />} />
          <Route path="*" element={<Navigate to={tecnico ? "/" : "/noticias"} replace />} />
        </Routes>
      </main>
    </div>
  );
}
