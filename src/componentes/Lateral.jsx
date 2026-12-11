import { NavLink } from "react-router-dom";
import { Waves, LayoutDashboard, Users, CalendarDays, ClipboardCheck, Newspaper, LogOut } from "lucide-react";
import { modo } from "../api/index.js";

const vistas = [
  { ruta: "/", nombre: "Panel", icono: LayoutDashboard },
  { ruta: "/atletas", nombre: "Atletas", icono: Users },
  { ruta: "/grupos", nombre: "Grupos y horarios", icono: CalendarDays },
  { ruta: "/asistencia", nombre: "Asistencia", icono: ClipboardCheck },
  { ruta: "/noticias", nombre: "Noticias", icono: Newspaper },
];

export default function Lateral({ club, usuario, alSalir }) {
  return (
    <nav className="lateral">
      <div className="marca">
        <Waves size={20} strokeWidth={2.4} />
        <span>{club.nombre}</span>
      </div>

      <ul className="menu">
        {vistas.map((v) => {
          const Icono = v.icono;
          return (
            <li key={v.ruta}>
              <NavLink
                to={v.ruta}
                end={v.ruta === "/"}
                className={({ isActive }) => (isActive ? "menu__item menu__item--activo" : "menu__item")}
              >
                <Icono size={17} strokeWidth={2.2} />
                <span>{v.nombre}</span>
              </NavLink>
            </li>
          );
        })}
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
        <p className="lateral__club">{[club.localidad, club.temporada && `Temporada ${club.temporada}`].filter(Boolean).join(" · ")}</p>
        {modo === "demo" && <span className="lateral__modo">Datos de ejemplo</span>}
      </div>
    </nav>
  );
}
