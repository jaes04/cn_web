import { repo } from "../api/index.js";
import { usarDatos } from "../api/usarDatos.js";
import { Cargando, Fallo } from "../componentes/Estado.jsx";
import Cuerda from "../componentes/Cuerda.jsx";

export default function Grupos() {
  const { datos, error, cargando } = usarDatos(() =>
    Promise.all([repo.listarGrupos(), repo.listarHorarios(), repo.listarAtletas()]).then(
      ([grupos, calendario, atletas]) => ({ grupos, ...calendario, atletas })
    )
  );

  if (cargando) return <Cargando que="los horarios" />;
  if (error) return <Fallo error={error} />;

  const { grupos, horarios, dias, atletas } = datos;

  return (
    <>
      <div className="cabecera">
        <div>
          <h1 className="titulo">Grupos y horarios</h1>
          <p className="subtitulo">Horario semanal de cada grupo</p>
        </div>
      </div>

      <Cuerda />

      <div className="parrilla" style={{ "--dias": dias.length }}>
        <div className="parrilla__cabecera">
          <span />
          {dias.map((d) => (
            <span key={d} className="parrilla__dia">{d}</span>
          ))}
        </div>

        {grupos.map((g) => (
          <div key={g.id} className="parrilla__fila">
            <div className="parrilla__grupo">
              <span className="parrilla__nombre">{g.nombre}</span>
              <span className="parrilla__meta">
                {atletas.filter((a) => a.grupo === g.id).length} atletas · {g.descripcion}
              </span>
              <span className="parrilla__tecnico">{g.tecnico}</span>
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
        ))}
      </div>

      <p className="nota">
        Arrastrar una franja a otro día es el siguiente paso natural de esta pantalla; por ahora las franjas son fijas.
      </p>
    </>
  );
}
