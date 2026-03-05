import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const outputFiles = [
  "public/pokemon_characters.json",
  "docs/pokemon_characters.json",
  "pokemon-json/pokemon_characters.json",
  "pokemon-json/public/pokemon_characters.json",
  "mongodb/pokemon_characters.json",
];

const fallbackFiles = [
  "pokemon-json/pokemon_characters.json",
  "mongodb/pokemon_characters.json",
];

const reportFile = "state/pokemon-pull-report.json";
const defaultLimit = Number.parseInt(process.env.POKEMON_LIMIT || "151", 10);

function cleanOptionalText(value) {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length > 0 ? text : "";
}

function cleanText(value, fallback = "Unknown") {
  const text = cleanOptionalText(value);
  return text.length > 0 ? text : fallback;
}

function toTitleCase(value) {
  const text = cleanOptionalText(value);
  if (text.length === 0) return "";

  return text
    .split(/[-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function generationFromId(id) {
  const dexId = Number(id);
  if (!Number.isFinite(dexId) || dexId <= 0) return "Unknown";
  if (dexId <= 151) return "Generation I";
  if (dexId <= 251) return "Generation II";
  if (dexId <= 386) return "Generation III";
  if (dexId <= 493) return "Generation IV";
  if (dexId <= 649) return "Generation V";
  if (dexId <= 721) return "Generation VI";
  if (dexId <= 809) return "Generation VII";
  if (dexId <= 905) return "Generation VIII";
  if (dexId <= 1025) return "Generation IX";
  return "Unknown";
}

function formatHeight(decimeters) {
  const value = Number(decimeters);
  if (!Number.isFinite(value) || value <= 0) return "Unknown";
  return `${(value / 10).toFixed(1)} m`;
}

function formatWeight(hectograms) {
  const value = Number(hectograms);
  if (!Number.isFinite(value) || value <= 0) return "Unknown";
  return `${(value / 10).toFixed(1)} kg`;
}

function parseTypes(record) {
  if (Array.isArray(record?.types) && record.types.length > 0) {
    if (typeof record.types[0] === "string") {
      return record.types.map((type) => toTitleCase(type)).filter(Boolean);
    }

    return record.types
      .map((entry) => entry?.type?.name || entry?.name)
      .map((type) => toTitleCase(type))
      .filter(Boolean);
  }

  if (typeof record?.description === "string") {
    const match = record.description.match(/Type:\s*([^,]+)/i);
    if (match?.[1]) {
      return match[1]
        .split("/")
        .map((type) => toTitleCase(type.trim()))
        .filter(Boolean);
    }
  }

  return [];
}

function parseAbilities(record) {
  if (Array.isArray(record?.abilities) && record.abilities.length > 0) {
    if (typeof record.abilities[0] === "string") {
      return record.abilities.map((ability) => toTitleCase(ability)).filter(Boolean);
    }

    return record.abilities
      .map((entry) => entry?.ability?.name || entry?.name)
      .map((ability) => toTitleCase(ability))
      .filter(Boolean);
  }

  if (typeof record?.abilities === "string") {
    return record.abilities
      .split(",")
      .map((ability) => toTitleCase(ability.trim()))
      .filter(Boolean);
  }

  return [];
}

function normalizePokemonRecord(record) {
  const rawId =
    record?.id === undefined || record?.id === null ? "" : String(record.id).trim();
  const name = toTitleCase(record?.name || "");

  const types = parseTypes(record);
  const abilities = parseAbilities(record);

  const generation = cleanText(record?.generation, generationFromId(rawId));
  const height = cleanText(record?.height, formatHeight(record?.heightDecimeters || record?.height));
  const weight = cleanText(record?.weight, formatWeight(record?.weightHectograms || record?.weight));

  const image = cleanText(
    record?.image ||
      record?.sprites?.other?.["official-artwork"]?.front_default ||
      record?.sprites?.front_default,
    ""
  );

  const rawBaseExperience = record?.baseExperience ?? record?.base_experience;
  const baseExperience =
    rawBaseExperience === undefined || rawBaseExperience === null
      ? null
      : Number(rawBaseExperience);

  const species = cleanText(record?.species || record?.fullName || name, name);
  const primaryType = types.length > 0 ? types[0] : "Unknown";

  const description =
    cleanOptionalText(record?.description) ||
    `Type: ${types.length > 0 ? types.join("/").toLowerCase() : "unknown"}, ${generation}`;

  const numericId = rawId.length > 0 ? Number(rawId) : null;

  return {
    id: Number.isFinite(numericId) ? numericId : null,
    name,
    species,
    types,
    primaryType,
    generation,
    abilities,
    height,
    weight,
    baseExperience,
    description,
    image,
  };
}

function characterKey(character) {
  if (character.id !== null && Number.isFinite(Number(character.id))) {
    return `id:${character.id}`;
  }
  return `name:${character.name.toLowerCase()}`;
}

function characterScore(character) {
  let score = 0;
  if (character.image.length > 0) score += 4;
  if (character.types.length > 0) score += 2;
  if (character.abilities.length > 0) score += 2;
  if (character.generation !== "Unknown") score += 1;
  if (character.height !== "Unknown") score += 1;
  if (character.weight !== "Unknown") score += 1;
  if (character.baseExperience !== null) score += 1;
  return score;
}

function dedupeCharacters(characters) {
  const map = new Map();
  let dropped = 0;

  for (const record of characters) {
    const normalized = normalizePokemonRecord(record);
    if (normalized.name.length === 0) continue;

    const key = characterKey(normalized);
    const existing = map.get(key);

    if (!existing) {
      map.set(key, normalized);
      continue;
    }

    dropped += 1;

    if (characterScore(normalized) > characterScore(existing)) {
      map.set(key, normalized);
    }
  }

  return {
    characters: [...map.values()].sort((a, b) => a.name.localeCompare(b.name)),
    dropped,
  };
}

async function loadDatasetFromFile(relPath) {
  const fullPath = path.resolve(repoRoot, relPath);

  try {
    const content = await readFile(fullPath, "utf8");
    const parsed = JSON.parse(content);
    const records = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.characters)
        ? parsed.characters
        : [];

    if (records.length === 0) return [];
    return dedupeCharacters(records).characters;
  } catch {
    return [];
  }
}

async function loadPreviousDataset() {
  return loadDatasetFromFile(outputFiles[0]);
}

function hasCharacterChanged(previous, current) {
  const fields = [
    "name",
    "species",
    "primaryType",
    "generation",
    "height",
    "weight",
    "description",
    "image",
  ];

  if (fields.some((field) => previous[field] !== current[field])) {
    return true;
  }

  if (JSON.stringify(previous.types) !== JSON.stringify(current.types)) return true;
  if (JSON.stringify(previous.abilities) !== JSON.stringify(current.abilities)) return true;
  if (previous.baseExperience !== current.baseExperience) return true;

  return false;
}

function buildChangeReport(previous, current) {
  const previousMap = new Map(previous.map((character) => [characterKey(character), character]));
  const currentMap = new Map(current.map((character) => [characterKey(character), character]));

  const added = [];
  const removed = [];
  const updated = [];

  for (const [key, character] of currentMap.entries()) {
    if (!previousMap.has(key)) {
      added.push(character.name);
      continue;
    }

    const oldCharacter = previousMap.get(key);
    if (hasCharacterChanged(oldCharacter, character)) {
      updated.push(character.name);
    }
  }

  for (const [key, character] of previousMap.entries()) {
    if (!currentMap.has(key)) {
      removed.push(character.name);
    }
  }

  added.sort((a, b) => a.localeCompare(b));
  removed.sort((a, b) => a.localeCompare(b));
  updated.sort((a, b) => a.localeCompare(b));

  return {
    previousCount: previous.length,
    currentCount: current.length,
    added,
    removed,
    updated,
  };
}

function formatNamePreview(names, limit = 15) {
  if (names.length === 0) return "none";
  if (names.length <= limit) return names.join(", ");
  const head = names.slice(0, limit).join(", ");
  return `${head}, ... (+${names.length - limit} more)`;
}

async function fetchJson(url) {
  const response = await fetch(url);
  const text = await response.text();
  let data;

  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }

  if (!response.ok) {
    const reason = data?.message || text.slice(0, 200) || "Unknown API error";
    throw new Error(`HTTP ${response.status}: ${reason}`);
  }

  return data;
}

async function mapConcurrent(items, worker, concurrency = 12) {
  const results = new Array(items.length);
  let index = 0;

  async function runWorker() {
    while (index < items.length) {
      const currentIndex = index;
      index += 1;
      results[currentIndex] = await worker(items[currentIndex], currentIndex);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker());
  await Promise.all(workers);
  return results;
}

async function pullFromPokeApi(limit) {
  const safeLimit = Number.isFinite(limit) && limit > 0 ? limit : 151;
  console.log(`Pulling Pokemon from official PokeAPI (limit=${safeLimit})...`);

  const listData = await fetchJson(`https://pokeapi.co/api/v2/pokemon?limit=${safeLimit}&offset=0`);
  const results = listData?.results;

  if (!Array.isArray(results) || results.length === 0) {
    throw new Error("Unexpected PokeAPI list response shape.");
  }

  const details = await mapConcurrent(
    results,
    async (item) => {
      const detail = await fetchJson(item.url);
      return normalizePokemonRecord({
        id: detail.id,
        name: detail.name,
        species: detail.species?.name,
        types: detail.types,
        abilities: detail.abilities,
        heightDecimeters: detail.height,
        weightHectograms: detail.weight,
        base_experience: detail.base_experience,
        image:
          detail.sprites?.other?.["official-artwork"]?.front_default || detail.sprites?.front_default,
      });
    },
    12
  );

  return details.filter((character) => character.name.length > 0 && character.image.length > 0);
}

async function pullFromLocalFallback() {
  for (const relPath of fallbackFiles) {
    const records = await loadDatasetFromFile(relPath);
    if (records.length > 0) {
      console.warn(`Using local fallback dataset: ${relPath}`);
      return records;
    }
  }

  throw new Error("Local fallback dataset was not found.");
}

async function writeDataset(characters) {
  const payload = `${JSON.stringify(characters, null, 2)}\n`;

  for (const relPath of outputFiles) {
    const fullPath = path.resolve(repoRoot, relPath);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, payload, "utf8");
    console.log(`Wrote ${characters.length} records -> ${relPath}`);
  }
}

async function writeReport(report) {
  const fullPath = path.resolve(repoRoot, reportFile);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(`Wrote change report -> ${reportFile}`);
}

async function main() {
  const previousCharacters = await loadPreviousDataset();
  let characters = [];
  let source = "";
  let duplicateDrops = 0;

  try {
    characters = await pullFromPokeApi(defaultLimit);
    source = "official PokeAPI";
  } catch (error) {
    console.warn(`Official PokeAPI failed: ${error.message}`);
  }

  if (characters.length === 0) {
    characters = await pullFromLocalFallback();
    source = "local fallback dataset";
  }

  if (characters.length === 0) {
    throw new Error("No Pokemon characters were pulled from any source.");
  }

  const dedupeResult = dedupeCharacters(characters);
  characters = dedupeResult.characters;
  duplicateDrops = dedupeResult.dropped;

  const diff = buildChangeReport(previousCharacters, characters);

  await writeDataset(characters);
  await writeReport({
    createdAt: new Date().toISOString(),
    source,
    totalPulled: characters.length,
    duplicatesDropped: duplicateDrops,
    ...diff,
    addedNames: diff.added,
    removedNames: diff.removed,
    updatedNames: diff.updated,
  });

  console.log("");
  console.log(`Done. Pulled ${characters.length} Pokemon records from ${source}.`);
  console.log(`Deduplicated records dropped: ${duplicateDrops}`);
  console.log(`Change report vs previous pull: ${diff.previousCount} -> ${diff.currentCount}`);
  console.log(`New records: ${diff.added.length}`);
  console.log(`Removed records: ${diff.removed.length}`);
  console.log(`Updated records: ${diff.updated.length}`);
  console.log(`New names: ${formatNamePreview(diff.added)}`);
  console.log(`Removed names: ${formatNamePreview(diff.removed)}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
