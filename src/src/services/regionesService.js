import { api } from "./api";

export const listarRegiones = () => api("/regiones");
// devuelve [{ id, nombre }]

export const listarComunas = (idRegion) => api(`/regiones/${idRegion}/comunas`);
// devuelve [{ id, nombre, idRegion }]