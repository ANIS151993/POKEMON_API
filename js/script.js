let input = document.getElementById("input-box");
let button = document.getElementById("submit-button");
let showContainer = document.getElementById("show-container");
let listContainer = document.getElementById("autocomplete-list");

let characters = [];
let currentCharacter = null;

const typeColorMap = {
  normal: "#9aa5b1",
  fire: "#f28f3b",
  water: "#4d9de0",
  electric: "#f9c80e",
  grass: "#7ac74c",
  ice: "#9de7ff",
  fighting: "#c8553d",
  poison: "#9c6ade",
  ground: "#c49a6c",
  flying: "#89aae6",
  psychic: "#ff6f91",
  bug: "#93c47d",
  rock: "#b8a07d",
  ghost: "#7e57c2",
  dragon: "#5a67d8",
  dark: "#4a5568",
  steel: "#7d8fa3",
  fairy: "#ffb3d1",
};

function toTitleCase(value) {
  if (!value || typeof value !== "string") return "Unknown";
  return value
    .split(/[-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function normalizeTypes(character) {
  if (Array.isArray(character.types) && character.types.length > 0) {
    return character.types.map((t) => toTitleCase(t));
  }

  if (typeof character.types === "string" && character.types.trim().length > 0) {
    return character.types
      .split(/[,/]/)
      .map((t) => toTitleCase(t.trim()))
      .filter(Boolean);
  }

  if (typeof character.description === "string") {
    const match = character.description.match(/Type:\s*([^,]+)/i);
    if (match?.[1]) {
      return match[1]
        .split("/")
        .map((t) => toTitleCase(t.trim()))
        .filter(Boolean);
    }
  }

  return ["Unknown"];
}

function getGeneration(character) {
  if (character.generation) return character.generation;

  if (typeof character.description === "string") {
    const match = character.description.match(/Generation:\s*([A-Za-z0-9]+)/i);
    if (match?.[1]) return `Generation ${match[1]}`;
  }

  return "Unknown";
}

function getAbilities(character) {
  if (Array.isArray(character.abilities) && character.abilities.length > 0) {
    return character.abilities.map((ability) => toTitleCase(ability)).join(", ");
  }

  if (typeof character.abilities === "string" && character.abilities.trim().length > 0) {
    return character.abilities;
  }

  return "Unknown";
}

function getPrimaryType(character) {
  if (character.primaryType) return toTitleCase(character.primaryType);
  const types = normalizeTypes(character);
  return types[0] || "Unknown";
}

function getTypeColor(primaryType) {
  const key = primaryType.toLowerCase();
  return typeColorMap[key] || "#f9c80e";
}

function displayWords(value) {
  input.value = value;
  removeElements();
}

function removeElements() {
  listContainer.innerHTML = "";
}

function buildDropdownItems(list, searchTerm) {
  removeElements();

  list.forEach((character) => {
    let name = character.name;
    let div = document.createElement("div");
    div.classList.add("autocomplete-items");
    div.setAttribute("onclick", `displayWords('${name.replace(/'/g, "\\'")}')`);

    let word = name;
    if (searchTerm) {
      const idx = name.toLowerCase().indexOf(searchTerm.toLowerCase());
      if (idx !== -1) {
        word =
          name.substr(0, idx) +
          "<b>" +
          name.substr(idx, searchTerm.length) +
          "</b>" +
          name.substr(idx + searchTerm.length);
      }
    }

    const letter = name[0].toUpperCase();
    div.setAttribute("data-letter", letter);

    const dexId = character.id !== undefined && character.id !== null ? `#${character.id}` : "#--";
    div.innerHTML = `<p class="item"><span>${word}</span><small>${dexId}</small></p>`;
    listContainer.appendChild(div);
  });

  if (!searchTerm) {
    addAlphabetHeaders();
  }
}

function addAlphabetHeaders() {
  const items = listContainer.querySelectorAll(".autocomplete-items");
  let lastLetter = "";

  items.forEach((item) => {
    const letter = item.getAttribute("data-letter");
    if (letter !== lastLetter) {
      const header = document.createElement("div");
      header.classList.add("alpha-header");
      header.textContent = letter;
      listContainer.insertBefore(header, item);
      lastLetter = letter;
    }
  });
}

function buildInlineFallbackSvg(name) {
  const initials =
    name
      .split(/[\s-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "?";

  const safeName = name
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 520">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0c1535"/>
          <stop offset="100%" stop-color="#041327"/>
        </linearGradient>
      </defs>
      <rect width="640" height="520" fill="url(#bg)"/>
      <circle cx="520" cy="80" r="150" fill="#ffcb05" opacity="0.25"/>
      <circle cx="120" cy="450" r="160" fill="#2a75bb" opacity="0.25"/>
      <text x="50%" y="46%" text-anchor="middle" fill="#f8fafc" font-size="132" font-family="Arial, sans-serif" font-weight="700">${initials}</text>
      <text x="50%" y="62%" text-anchor="middle" fill="#cbd5e1" font-size="28" font-family="Arial, sans-serif">${safeName}</text>
      <text x="50%" y="72%" text-anchor="middle" fill="#94a3b8" font-size="18" font-family="Arial, sans-serif">Image unavailable</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function setInlineFallback(imgEl, name) {
  imgEl.onerror = null;
  imgEl.src = buildInlineFallbackSvg(name);
}

function showLoading() {
  showContainer.innerHTML = `
    <div class="loading-card">
      <div class="shimmer-img"></div>
      <div class="shimmer-line" style="width:55%"></div>
      <div class="shimmer-line" style="width:35%"></div>
      <div class="shimmer-line" style="width:70%"></div>
      <div class="shimmer-line" style="width:60%;margin-bottom:1.5em"></div>
    </div>`;
}

function downloadImage(url, filename) {
  const btn = document.querySelector(".download-btn");
  if (btn) {
    btn.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="animation:spin 0.8s linear infinite"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-.18-4.88"/></svg> Downloading...';
    btn.disabled = true;
  }

  const img = new Image();
  img.crossOrigin = "anonymous";

  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d").drawImage(img, 0, 0);

    canvas.toBlob(
      (blob) => {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = filename + ".jpg";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 200);

        if (btn) {
          btn.innerHTML =
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Downloaded!';
          setTimeout(() => {
            btn.innerHTML =
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Download';
            btn.disabled = false;
          }, 2000);
        }
      },
      "image/jpeg",
      0.95
    );
  };

  img.onerror = () => {
    fetch(url)
      .then((r) => r.blob())
      .then((blob) => {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = filename + ".jpg";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 200);
      })
      .catch(() => window.open(url, "_blank"));

    if (btn) {
      btn.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Download';
      btn.disabled = false;
    }
  };

  img.src = url + (url.includes("?") ? "&" : "?") + "_t=" + Date.now();
}

function showCard(character) {
  currentCharacter = character;

  const safeName = character.name.replace(/'/g, "\\'");
  const types = normalizeTypes(character);
  const primaryType = getPrimaryType(character);
  const generation = getGeneration(character);
  const abilities = getAbilities(character);
  const typeColor = getTypeColor(primaryType);

  const species = character.species || character.fullName || character.name;
  const height = character.height || "Unknown";
  const weight = character.weight || "Unknown";
  const baseExperience =
    character.baseExperience !== undefined && character.baseExperience !== null
      ? character.baseExperience
      : "Unknown";

  showContainer.innerHTML = `
    <div class="card-container">
      <div class="card-image-wrapper">
        <img
          id="char-img"
          src="${character.image}"
          alt="${character.name}"
          onerror="setInlineFallback(this, '${safeName}')"
        />
        <div class="card-image-id">Dex ID: ${character.id || "--"}</div>

        <button
          class="download-btn"
          onclick="downloadImage('${character.image}', '${safeName}')"
          title="Download Image"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Download
        </button>
      </div>

      <div class="card-body">
        <div class="character-name">${character.name}</div>
        <div class="meta-row">
          <span class="type-chip" style="--type-color:${typeColor};">${primaryType}</span>
          <span class="generation-chip">${generation}</span>
        </div>
        <div class="divider"></div>
        <div class="info-list">
          <div class="info-row">
            <span class="info-label">Species</span>
            <span class="info-value">${species}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Types</span>
            <span class="info-value">${types.join(", ")}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Abilities</span>
            <span class="info-value">${abilities}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Height</span>
            <span class="info-value">${height}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Weight</span>
            <span class="info-value">${weight}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Base Exp</span>
            <span class="info-value">${baseExperience}</span>
          </div>
        </div>
      </div>
    </div>`;
}

function findCharacter(rawValue) {
  const value = rawValue.trim().toLowerCase();
  if (!value) return null;

  const exactByName = characters.find((c) => c.name.toLowerCase() === value);
  if (exactByName) return exactByName;

  const exactById = characters.find((c) => String(c.id) === value);
  if (exactById) return exactById;

  return null;
}

input.addEventListener("focus", () => {
  if (
    input.value.trim().length === 0 ||
    characters.some((c) => c.name.toLowerCase() === input.value.toLowerCase())
  ) {
    buildDropdownItems(characters, "");
  }
});

input.addEventListener("click", () => {
  if (listContainer.innerHTML === "") {
    buildDropdownItems(characters, "");
  }
});

input.addEventListener("keyup", (e) => {
  if (e.key === "Enter") return;

  const searchTerm = input.value.trim();
  if (searchTerm.length === 0) {
    buildDropdownItems(characters, "");
    return;
  }

  const matches = characters.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(c.id || "").includes(searchTerm)
  );

  if (matches.length > 0) {
    buildDropdownItems(matches, searchTerm);
  } else {
    removeElements();
  }
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-wrapper")) removeElements();
});

button.addEventListener("click", () => {
  const val = input.value.trim();
  if (!val) {
    alert("Input cannot be blank");
    return;
  }

  removeElements();
  showLoading();

  setTimeout(() => {
    const character = findCharacter(val);

    if (!character) {
      showContainer.innerHTML = `
        <div class="not-found">
          <span>&#128269;</span>
          Pokemon not found.<br>Click the search bar to browse all Pokemon.
        </div>`;
      return;
    }

    showCard(character);
  }, 350);
});

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") button.click();
});

fetch("pokemon_characters.json")
  .then((response) => response.json())
  .then((rawData) => {
    const dataset = Array.isArray(rawData)
      ? rawData
      : Array.isArray(rawData?.characters)
        ? rawData.characters
        : [];

    characters = dataset
      .map((character) => ({
        ...character,
        name: toTitleCase(String(character.name || "").trim()),
      }))
      .filter((character) => character.name.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name));

    if (characters.length === 0) {
      throw new Error("No Pokemon records found in dataset.");
    }

    const random = characters[Math.floor(Math.random() * characters.length)];
    input.value = random.name;
    buildDropdownItems(characters, "");
    showCard(random);
  })
  .catch((error) => {
    console.error(error);
    showContainer.innerHTML = `
      <div class="not-found">
        <span>&#9888;</span>
        Unable to load Pokemon dataset.
      </div>`;
  });

window.displayWords = displayWords;
window.setInlineFallback = setInlineFallback;
window.downloadImage = downloadImage;
