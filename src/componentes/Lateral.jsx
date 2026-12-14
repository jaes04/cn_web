import { NavLink } from "react-router-dom";
import { LogOut } from "lucide-react";
import { esCuerpoTecnico } from "../dominio.js";
import { modo } from "../api/index.js";
import Escudo from "./Escudo.jsx";
import Icono from "./Icono.jsx";

const vistas = [
  { ruta: "/", nombre: "Panel", icono: "panel", soloTecnico: true },
  { ruta: "/atletas", nombre: "Atletas", icono: "atletas", soloTecnico: true },
  { ruta: "/grupos", nombre: "Grupos y horarios", icono: "grupos", soloTecnico: true },
  { ruta: "/asistencia", nombre: "Asistencia", icono: "asistencia", soloTecnico: true },
  { ruta: "/calendario", nombre: "Calendario", icono: "calendario", soloTecnico: true },
  { ruta: "/informes", nombre: "Informes", icono: "informes", soloTecnico: true },
  { ruta: "/noticias", nombre: "Noticias", icono: "noticias" },
  { ruta: "/familia", nombre: "Mi familia", icono: "familia", soloFamilia: true },
];

export default function Lateral({ club, usuario, alSalir, temporadas, temporada, alElegirTemporada }) {
  const tecnico = esCuerpoTecnico(usuario);
  return (
    <nav className="lateral">
      <div className="marca">
        <Escudo />
        <span>{club.nombre}</span>
      </div>

      <ul className="menu">
        {vistas.filter((v) => (v.soloTecnico ? tecnico : v.soloFamilia ? !tecnico : true)).map((v) => (
          <li key={v.ruta}>
            <NavLink
              to={v.ruta}
              end={v.ruta === "/"}
              className={({ isActive }) => (isActive ? "menu__item menu__item--activo" : "menu__item")}
            >
              <Icono nombre={v.icono} />
              <span>{v.nombre}</span>
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="lateral__pie">
        <div className="usuario">
          <p className="usuario__nombre">{usuario.nombre ?? usuario.correo}</p>
          <p>{usuario.rol}</p>
        </div>
        <button className="salir" onClick={alSalir} aria-label="Cerrar sesión">
          <LogOut size={16} strokeWidth={2.2} />
          <span>Cerrar sesión</span>
        </button>
        {tecnico && temporadas?.length > 0 ? (
          <>
            <p className="lateral__club">{club.localidad}</p>
            <label className="temporada">
              <span>Temporada</span>
              <select value={temporada ?? ""} onChange={(e) => alElegirTemporada(e.target.value)}>
                {temporadas.map((t) => (
                  <option key={t.id} value={t.id}>{t.activa ? `${t.nombre} · activa` : t.nombre}</option>
                ))}
              </select>
            </label>
          </>
        ) : (
          <p className="lateral__club">{[club.localidad, club.temporada && `Temporada ${club.temporada}`].filter(Boolean).join(" · ")}</p>
        )}
        {modo === "demo" && <span className="lateral__modo">Datos de ejemplo</span>}
      </div>
    </nav>
  );
}
