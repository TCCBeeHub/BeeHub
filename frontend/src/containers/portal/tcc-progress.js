const URL_FIELDS = ["linkArtigo", "linkSlide", "linkSite"];
const TEXT_FIELDS = ["tema", "descricao"];
export const TCC_PROGRESS_FIELDS = [...TEXT_FIELDS, ...URL_FIELDS];

export function isValidTccUrl(value) {
  if (!value?.trim()) return false;
  try {
    const url = new URL(value.trim());
    return ["http:", "https:"].includes(url.protocol) && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export function calculateTccProgress(tcc) {
  const completedFields = TCC_PROGRESS_FIELDS.filter((field) =>
    URL_FIELDS.includes(field)
      ? isValidTccUrl(tcc?.[field])
      : Boolean(tcc?.[field]?.trim()),
  ).length;

  return {
    completedFields,
    totalFields: TCC_PROGRESS_FIELDS.length,
    percentage: Math.round(
      (completedFields / TCC_PROGRESS_FIELDS.length) * 100,
    ),
  };
}
