// Seriales de tablets: 15 caracteres alfanuméricos que pueden incluir "/"
const SERIAL_REGEX = /^[0-9A-Z/]{15}$/;

// Algoritmo de Luhn (módulo 10): valida el dígito de control de un IMEI de 15 dígitos.
// Si el serial contiene letras o "/" es un SN de tablet: no aplica Luhn, pero los primeros
// 5 caracteres deben ser digitos y el 6to obligatoriamente "/" para considerarse valido.
export const isValidImei = (imei) => {
  if (!SERIAL_REGEX.test(imei)) return false;
  if (!/^\d{15}$/.test(imei)) {
    // SN de tablet: los primeros 5 caracteres deben ser numericos y el 6to debe ser "/"
    return /^\d{5}\//.test(imei);
  }
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = Number(imei[14 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
};
