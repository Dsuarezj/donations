export interface SitrepProvince {
  name: string;
  events: number;
  deaths: number;
  injured: number;
  impacted: number;
  affected: number;
  displaced: number;
  familiesAffected: number;
  familiesDisplaced: number;
  homesAffected: number;
  homesDestroyed: number;
}

export interface SitrepEvent {
  province: string;
  canton: string;
  parish: string;
  sectors: string;
  kind: string;
  date: string;
  affected: number;
  displaced: number;
  estimated: number;
  families: number;
  homesAffected: number;
  homesDestroyed: number;
  deaths: number;
  missing: number;
  sheltered: number;
}

export interface SitrepShelter {
  province: string;
  place: string;
  openedOn: string;
  families: number;
  people: number;
}

export interface SitrepSnapshot {
  report: { number: number; publishedOn: string; publishedAt: string; url: string };
  national: SitrepProvince & {
    provinces: number;
    cantons: number;
    parishes: number;
    shelters: number;
    shelteredFamilies: number;
    shelteredPeople: number;
  };
  provinces: SitrepProvince[];
  events: SitrepEvent[];
  shelters: SitrepShelter[];
}

export const PROVINCES = [
  "Azuay",
  "Bolívar",
  "Cañar",
  "Carchi",
  "Chimborazo",
  "Cotopaxi",
  "El Oro",
  "Esmeraldas",
  "Galápagos",
  "Guayas",
  "Imbabura",
  "Loja",
  "Los Ríos",
  "Manabí",
  "Morona Santiago",
  "Napo",
  "Orellana",
  "Pastaza",
  "Pichincha",
  "Santa Elena",
  "Santo Domingo de los Tsáchilas",
  "Sucumbíos",
  "Tungurahua",
  "Zamora Chinchipe"
];

const PROVINCE_ALIASES: Record<string, string> = {
  "sto domingo": "Santo Domingo de los Tsáchilas",
  "santo domingo": "Santo Domingo de los Tsáchilas"
};

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre"
];

const TABLE_VALUE = "(?:\\d[\\d.,]*|-)";
const PROVINCE_ROW = new RegExp(`^(\\d{1,2}) ([^\\d]+?) ((?:${TABLE_VALUE} ){21,}${TABLE_VALUE})$`);
const ROW_START = /^\d{1,2} [^\d]+$/;
const EVENT_HEADER = /^• (.+?) \/ (.+?) \/ (.+?) \/ (.*)$/;
const EVENT_KIND = /^(.+?) • (\d{4}-\d{2}-\d{2}) \d{1,2}:\d{2}$/;
const EVENT_METRIC = /^- ([\d.,]+) (.+?)\.?$/;
const SHELTER_ROW = /^\d+ (.+?) (?:Albergue|Refugio) temporal .+ (\d{4}-\d{2}-\d{2}) (\d+) (\d+)$/;
const SHELTER_TOTALS = /^(?:-|Total) ([\d.]+) ([\d.]+)$/;
const LONE_BULLET = /^•\n/gm;

export function placeKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function canonicalProvince(name: string): string | undefined {
  const key = placeKey(name);
  return PROVINCE_ALIASES[key] ?? PROVINCES.find((province) => placeKey(province) === key);
}

function titleCase(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) =>
      /^(de|del|la|las|los|el|y)$/i.test(word)
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join(" ")
    .replace(/^./, (first) => first.toUpperCase());
}

function parseCount(value: string): number {
  if (value === "-") {
    return 0;
  }
  if (/^\d{1,3}([.,]\d{3})+$/.test(value)) {
    return Number(value.replace(/[.,]/g, ""));
  }
  return Number(value.replace(",", "."));
}

function toProvince(name: string, values: number[], hasMissingColumn = false): SitrepProvince {
  const [events, deaths, injured, ...remaining] = values;
  const [impacted, affected, displaced, familiesAffected, familiesDisplaced, homesAffected, homesDestroyed] =
    hasMissingColumn ? remaining.slice(1) : remaining;
  return {
    name,
    events,
    deaths,
    injured,
    impacted,
    affected,
    displaced,
    familiesAffected,
    familiesDisplaced,
    homesAffected,
    homesDestroyed
  };
}

function parseProvinceTable(lines: string[]) {
  const hasMissingColumn = lines.some((line) => /^Personas extraviadas$/i.test(line));
  const provinces: SitrepProvince[] = [];
  let total: SitrepProvince | undefined;
  let pending = "";
  for (const rawLine of lines) {
    const line = pending ? `${pending} ${rawLine}` : rawLine;
    pending = "";
    const row = line.match(PROVINCE_ROW);
    if (!row) {
      if (ROW_START.test(rawLine)) {
        pending = rawLine;
      }
      continue;
    }
    const values = row[3].split(" ").map(parseCount);
    if (placeKey(row[2]).startsWith("total")) {
      total = toProvince("Total", values, hasMissingColumn);
      continue;
    }
    const name = canonicalProvince(row[2]);
    if (name && !provinces.some((province) => province.name === name)) {
      provinces.push(toProvince(name, values, hasMissingColumn));
    }
  }
  return { provinces, total };
}

function parseEvents(lines: string[]): SitrepEvent[] {
  const events: SitrepEvent[] = [];
  let header: RegExpMatchArray | null = null;
  let kind: RegExpMatchArray | null = null;
  let metrics: Record<string, number> = {};

  function close() {
    if (header && kind) {
      const metric = (...labels: string[]) => labels.reduce((sum, label) => sum + (metrics[label] ?? 0), 0);
      events.push({
        province: canonicalProvince(header[1]) ?? titleCase(header[1]),
        canton: titleCase(header[2]),
        parish: titleCase(header[3]),
        sectors: header[4].split(". ")[0].replace(/\.$/, "").trim(),
        kind: kind[1].trim(),
        date: kind[2],
        affected: metric("personas afectadas directamente", "personas afectadas directamente (evacuadas)"),
        displaced: metric("personas damnificadas"),
        estimated: metric("personas en zona afectada (estimación inicial / por evaluar)", "personas estimadas"),
        families: metric(
          "familias afectadas directamente",
          "familias afectadas directamente (evacuadas)",
          "familias damnificadas"
        ),
        homesAffected: metric("viviendas afectadas"),
        homesDestroyed: metric("viviendas destruidas"),
        deaths: metric("personas fallecidas", "persona fallecida"),
        missing: metric("personas extraviadas", "persona extraviada"),
        sheltered: metric("personas en sitios temporales de alojamiento")
      });
    }
    header = null;
    kind = null;
    metrics = {};
  }

  for (const line of lines) {
    const nextHeader = line.match(EVENT_HEADER);
    if (nextHeader) {
      close();
      header = nextHeader;
      continue;
    }
    if (!header) {
      continue;
    }
    if (!kind) {
      kind = line.match(EVENT_KIND);
      continue;
    }
    const metric = line.match(EVENT_METRIC);
    if (metric) {
      metrics[metric[2].trim()] = parseCount(metric[1]);
    } else if (line.startsWith("Acciones de respuesta")) {
      close();
    }
  }
  close();
  return events;
}

function findLeadingProvinceName(text: string): string | undefined {
  const textKey = placeKey(text);
  return [...PROVINCES, ...Object.keys(PROVINCE_ALIASES)].find((name) => textKey.startsWith(`${placeKey(name)} `));
}

function groupOpenShelterRows(lines: string[]): string[] {
  const start = lines.findIndex((line) => line.includes("Alojamientos Temporales Abiertos"));
  const rows: string[] = [];
  for (const line of start < 0 ? [] : lines.slice(start + 1)) {
    if (SHELTER_TOTALS.test(line)) {
      break;
    }
    const startsRow = /^\d+ /.test(line) && findLeadingProvinceName(line.replace(/^\d+ /, "")) !== undefined;
    if (startsRow) {
      rows.push(line);
    } else if (rows.length > 0) {
      rows[rows.length - 1] += ` ${line}`;
    }
  }
  return rows;
}

function parseShelters(lines: string[]): SitrepShelter[] {
  const shelters: SitrepShelter[] = [];
  for (const line of groupOpenShelterRows(lines)) {
    const row = line.match(SHELTER_ROW);
    const provinceName = row && findLeadingProvinceName(row[1]);
    const province = provinceName && canonicalProvince(provinceName);
    if (row && provinceName && province) {
      shelters.push({
        province,
        place: row[1].slice(provinceName.length).trim(),
        openedOn: row[2],
        families: Number(row[3]),
        people: Number(row[4])
      });
    }
  }
  return shelters;
}

export function parseSitrep(rawText: string, url: string): SitrepSnapshot {
  const text = rawText
    .replace(/\u2060/g, "")
    .replace(/\u00a0/g, " ")
    .replace(LONE_BULLET, "• ");
  const lines = text.split("\n").map((line) => line.replace(/\s+/g, " ").trim());
  const flat = lines.join(" ");

  const published = flat.match(
    /Fecha y hora de publicación: [^,]+, (\d{1,2}) de (\p{L}+) de (\d{4})\s*- (\d{2}):(\d{2})/u
  );
  const month = published ? MONTHS.indexOf(published[2].toLowerCase()) + 1 : 0;
  const publishedOn =
    published && month > 0 ? `${published[3]}-${String(month).padStart(2, "0")}-${published[1].padStart(2, "0")}` : "";
  const scope = flat.match(/afect(?:ando|ado) a (\d+) provincias, ([\d.]+) cantones y ([\d.]+) parroquias/i);
  const shelterCount = flat.match(/se han activado (\d+) alojamientos temporales/);
  const shelterStart = lines.findIndex((line) => line.includes("Alojamientos Temporales Abiertos"));
  const shelterTotals =
    shelterStart < 0
      ? undefined
      : lines
          .slice(shelterStart)
          .find((line) => SHELTER_TOTALS.test(line))
          ?.match(SHELTER_TOTALS);

  const { provinces, total } = parseProvinceTable(lines);
  const sum = (field: keyof Omit<SitrepProvince, "name">) =>
    provinces.reduce((result, province) => result + province[field], 0);
  const totals =
    total ??
    toProvince("Total", [
      sum("events"),
      sum("deaths"),
      sum("injured"),
      sum("impacted"),
      sum("affected"),
      sum("displaced"),
      sum("familiesAffected"),
      sum("familiesDisplaced"),
      sum("homesAffected"),
      sum("homesDestroyed")
    ]);

  return {
    report: {
      number: Number(flat.match(/SitRep (\d+)/)?.[1] ?? 0),
      publishedOn,
      publishedAt: published ? `${publishedOn}T${published[4]}:${published[5]}` : "",
      url
    },
    national: {
      ...totals,
      provinces: Number(scope?.[1] ?? 0),
      cantons: scope ? parseCount(scope[2]) : 0,
      parishes: scope ? parseCount(scope[3]) : 0,
      shelters: Number(shelterCount?.[1] ?? 0),
      shelteredFamilies: shelterTotals ? parseCount(shelterTotals[1]) : 0,
      shelteredPeople: shelterTotals ? parseCount(shelterTotals[2]) : 0
    },
    provinces,
    events: parseEvents(lines),
    shelters: parseShelters(lines)
  };
}

export function findSnapshotProblems(snapshot: SitrepSnapshot): string[] {
  const problems: string[] = [];
  if (snapshot.report.number <= 0) {
    problems.push("report number not found");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(snapshot.report.publishedOn)) {
    problems.push("publication date not found");
  }
  if (snapshot.provinces.length < 15) {
    problems.push(`only ${snapshot.provinces.length} province rows found`);
  }
  if (snapshot.national.impacted <= 0) {
    problems.push("national total of people impacted not found");
  }
  const provinceSum = snapshot.provinces.reduce((result, province) => result + province.impacted, 0);
  if (
    snapshot.national.impacted > 0 &&
    Math.abs(provinceSum - snapshot.national.impacted) > snapshot.national.impacted * 0.02
  ) {
    problems.push(`province rows add up to ${provinceSum}, but the national total is ${snapshot.national.impacted}`);
  }
  const impactedBreakdown = snapshot.national.affected + snapshot.national.displaced;
  if (
    snapshot.national.impacted > 0 &&
    Math.abs(impactedBreakdown - snapshot.national.impacted) > snapshot.national.impacted * 0.02
  ) {
    problems.push(
      `affected plus displaced add up to ${impactedBreakdown}, but national impacted is ${snapshot.national.impacted}`
    );
  }
  return problems;
}

const NATIONAL_REPORT_NAME =
  /^SitRep_No_(\d+)_Lluvias_\d{8}_al_(\d{2})(\d{2})(\d{4})_(\d{2})h(\d{2})(?:[\s._-].*|[a-z]+)?$/i;

export interface ReportCandidate {
  number: number;
  stamp: string;
  url: string;
}

export function rankReportCandidates(media: { title: string; url: string }[]): ReportCandidate[] {
  return media
    .flatMap(({ title, url }) => {
      const name = title.trim().match(NATIONAL_REPORT_NAME);
      return name
        ? [
            {
              number: Number(name[1]),
              stamp: `${name[4]}${name[3]}${name[2]}${name[5]}${name[6]}`,
              revised: /\brv\b/i.test(title),
              url
            }
          ]
        : [];
    })
    .sort(
      (first, second) =>
        second.number - first.number ||
        second.stamp.localeCompare(first.stamp) ||
        Number(second.revised) - Number(first.revised)
    )
    .map(({ number, stamp, url }) => ({ number, stamp, url }));
}
