// La demo se enseña cualquier día: sus fechas se calculan desde hoy para que no envejezca.
const dos = (n) => String(n).padStart(2, "0");

// "2026-12-11", hace tantos días.
export const haceDias = (dias, hoy = new Date()) => {
  const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - dias);
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
};

// "03/2027", dentro de tantos meses.
export const dentroDeMeses = (meses, hoy = new Date()) => {
  const d = new Date(hoy.getFullYear(), hoy.getMonth() + meses, 1);
  return `${dos(d.getMonth() + 1)}/${d.getFullYear()}`;
};
