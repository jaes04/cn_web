import { useState } from "react";
import { Plus, CalendarRange, Pencil } from "lucide-react";
import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";
import Cuerda from "../componentes/Cuerda.jsx";
import Etiqueta from "../componentes/Etiqueta.jsx";
import GestionGrupo from "../componentes/GestionGrupo.jsx";
import Temporadas from "../componentes/Temporadas.jsx";

// `temporada`: la que se está mirando. Crear y editar grupos, horarios y temporadas es de administración.
export default function Grupos({ usuario, temporada, temporadas, alCambiarTemporadas }) {
  // { grupo } para editar, { grupo: null } para uno nuevo, "temporadas", o null.
  const [ventana, setVentana] = useState(null);
  const [version, setVersion] = useState(0);
  const { datos, error, cargando } = usarDatos(
    () =>
      Promise.all([repo.listarGrupos(), repo.listarHorarios(), repo.listarAtletas()]).then(
        ([grupos, calendario, atletas]) => ({ grupos, ...calendario, atletas })
      ),
    [version]
  );

  if (cargando) return <Cargando que="los horarios" />;
  if (error) return <Fallo error={error} />;

  const { grupos, horarios, dias, atletas } = datos;
  const admin = usuario.admin;
  const cerrar = () => {
    setVentana(null);
    setVersion((v) => v + 1);
  };

  return (
    <>
      <div className="cabecera">
        <div>
          <h1 className="titulo">Grupos y horarios</h1>
          <p className="subtitulo">
            Horario semanal de cada grupo{temporada ? ` · temporada ${temporada.nombre}` : ""}
          </p>
        </div>
        {admin && (
          <div className="filtros">
            <button className="boton boton--fantasma" onClick={() => setVentana("temporadas")}>
              <CalendarRange size={16} strokeWidth={2.2} /> Temporadas
            </button>
            {temporada && (
              <button className="boton boton--agua" onClick={() => setVentana({ grupo: null })}>
                <Plus size={16} strokeWidth={2.2} /> Nuevo grupo
              </button>
            )}
          </div>
        )}
      </div>

      <Cuerda />

      {!temporada && (
        <p className="vacio">
          No hay ninguna temporada. {admin ? "Crea la primera desde «Temporadas»." : "La crea la administración del club."}
        </p>
      )}

      {temporada && grupos.length === 0 && (
        <p className="vacio">
          La temporada {temporada.nombre} todavía no tiene grupos.{" "}
          {admin ? "Puedes crearlos uno a uno o copiar los de otra temporada desde «Temporadas»." : ""}
        </p>
      )}

      {grupos.length > 0 && (
        <div className="parrilla" style={{ "--dias": dias.length }}>
          <div className="parrilla__cabecera">
            <span />
            {dias.map((d) => (
              <span key={d} className="parrilla__dia">{d}</span>
            ))}
          </div>

          {grupos.map((g) => {
            const miembros = atletas.filter((a) => a.grupo === g.id).length;
            const lleno = g.plazas != null && miembros >= g.plazas;
            return (
              <div key={g.id} className="parrilla__fila">
                <div className="parrilla__grupo">
                  <span className="parrilla__nombre">
                    {g.nombre}
                    {admin && (
                      <button className="parrilla__editar" onClick={() => setVentana({ grupo: g })} aria-label={`Editar ${g.nombre}`}>
                        <Pencil size={13} strokeWidth={2.2} />
                      </button>
                    )}
                  </span>
                  <span className="parrilla__meta">
                    {g.plazas != null ? `${miembros}/${g.plazas}` : miembros} atletas · {g.descripcion}
                  </span>
                  <span className="parrilla__tecnico">{g.tecnico}</span>
                  {lleno && <Etiqueta tono="aviso">Completo</Etiqueta>}
                </div>
                {dias.map((d) => {
                  const franja = horarios[g.id]?.[d];
                  return (
                    <div key={d} className={franja ? "hueco hueco--ocupado" : "hueco"}>
                      {franja && <span>{franja}</span>}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {admin && grupos.length > 0 && (
        <p className="nota">Para cambiar el horario, el técnico o las plazas de un grupo, pulsa el lápiz junto a su nombre.</p>
      )}

      {ventana === "temporadas" && (
        <Temporadas temporadas={temporadas} alCambiar={alCambiarTemporadas} alCerrar={cerrar} />
      )}
      {ventana?.grupo !== undefined && ventana !== "temporadas" && (
        <GestionGrupo key={ventana.grupo?.id ?? "nuevo"} grupo={ventana.grupo} temporada={temporada} alCerrar={cerrar} />
      )}
    </>
  );
}
