/**
 * Normaliza telefone para envio via WhatsApp (padrao Brasil: DDI 55).
 */
export function normalizePhone(phone) {
  let digits = String(phone || "").replace(/\D/g, "");
  if (!digits) {
    throw new Error("Informe um telefone valido (ex: 5511999999999)");
  }

  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  // Celular BR sem DDI: 10 (fixo antigo) ou 11 digitos (DDD + 9 + numero)
  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`;
  }

  if (!digits.startsWith("55") && digits.length >= 10 && digits.length <= 11) {
    digits = `55${digits}`;
  }

  if (digits.length < 12 || digits.length > 15) {
    throw new Error(
      "Telefone invalido. Use DDI 55 + DDD + numero (ex: 5511984102329 para (11) 98410-2329)"
    );
  }

  return digits;
}
