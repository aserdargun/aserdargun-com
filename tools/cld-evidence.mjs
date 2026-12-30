function validDay(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// The ECB observation is maintained separately from the provider price catalog.
export function hasDistinctEcbSource(archive, reference) {
  const { rate, source } = reference ?? {};
  if (!Array.isArray(archive) || !rate || !source || !source.id || rate.sourceId !== source.id) return false;
  if (rate.base !== "EUR" || rate.quote !== "USD" || !Number.isFinite(rate.rate) || rate.rate <= 0) return false;
  if (!validDay(rate.date) || !validDay(source.accessedAt) || source.accessedAt < rate.date) return false;
  const endpoint = "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A";
  return source.owner === "ecb" && source.kind === "exchange-rate" &&
    source.url === endpoint + "?startPeriod=" + rate.date + "&endPeriod=" + rate.date + "&format=csvdata" &&
    !archive.some((entry) => entry?.id === source.id || entry?.url === source.url);
}
