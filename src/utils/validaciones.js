export const LIMITES = { nombre: 80, direccion: 120, lugar: 80 }

const TELEFONO_VALIDO = /^\+?\d{7,15}$/

export function limpiarTelefonoEscrito(valor) {
  return (valor ?? '').replace(/[^\d+\s]/g, '')
}

export function normalizarTelefono(valor) {
  return (valor ?? '').toString().replace(/\s+/g, '')
}

export function telefonoValido(valor) {
  return TELEFONO_VALIDO.test(normalizarTelefono(valor))
}

export function normalizarTexto(texto) {
  return (texto ?? '')
    .toString()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}
