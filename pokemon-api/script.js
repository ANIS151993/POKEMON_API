let input = document.getElementById("input-box");
let button = document.getElementById("submit-button");
let showContainer = document.getElementById("show-container");
let listContainer = document.querySelector(".list");

// PokeAPI Configuration
const BASE_URL = "https://pokeapi.co/api/v2";

// Cache for storing pokemon details
let pokemonCache = {};

// All pokemon names for autocomplete
let allPokemonNames = [];

// Load all pokemon names on startup for autocomplete
async function loadAllPokemonNames() {
  try {
    const response = await fetch(`${BASE_URL}/pokemon?limit=151`);
    const data = await response.json();
    allPokemonNames = data.results.map((p) => p.name);
  } catch (error) {
    console.error("Error loading pokemon names:", error);
  }
}

function displayWords(value) {
  input.value = value;
  removeElements();
}

function removeElements() {
  listContainer.innerHTML = "";
}

// Autocomplete: filter local names based on user input
input.addEventListener("keyup", () => {
  removeElements();
  if (input.value.length < 2) {
    return;
  }

  const searchTerm = input.value.toLowerCase();
  const matches = allPokemonNames.filter((name) =>
    name.toLowerCase().includes(searchTerm)
  );

  // Display up to 5 autocomplete suggestions
  const suggestions = matches.slice(0, 5);

  suggestions.forEach((name) => {
    let div = document.createElement("div");
    div.style.cursor = "pointer";
    div.classList.add("autocomplete-items");
    const displayName = name[0].toUpperCase() + name.slice(1);
    div.setAttribute("onclick", `displayWords('${displayName}')`);

    // Highlight matching part
    const matchIndex = name.toLowerCase().indexOf(searchTerm.toLowerCase());
    let word;
    if (matchIndex !== -1) {
      word =
        displayName.substr(0, matchIndex) +
        "<b>" +
        displayName.substr(matchIndex, searchTerm.length) +
        "</b>" +
        displayName.substr(matchIndex + searchTerm.length);
    } else {
      word = displayName;
    }

    div.innerHTML = `<p class="item">${word}</p>`;
    listContainer.appendChild(div);
  });
});

// Button click: fetch and display the Pokemon character details
button.addEventListener("click", async () => {
  if (input.value.trim().length < 1) {
    alert("Input cannot be blank");
    return;
  }

  showContainer.innerHTML = "<p style='color:#fff'>Loading...</p>";
  removeElements();

  const searchTerm = input.value.trim().toLowerCase();

  try {
    // Check cache first
    let pokemon = pokemonCache[searchTerm];

    // If not in cache, fetch from API
    if (!pokemon) {
      const response = await fetch(`${BASE_URL}/pokemon/${encodeURIComponent(searchTerm)}`);

      if (!response.ok) {
        showContainer.innerHTML = "<p style='color:#fff'>Pokemon not found</p>";
        return;
      }

      pokemon = await response.json();
      pokemonCache[searchTerm] = pokemon;
    }

    // Extract pokemon details
    const pokeName = pokemon.name[0].toUpperCase() + pokemon.name.slice(1);
    const imageUrl =
      pokemon.sprites.other["official-artwork"].front_default ||
      pokemon.sprites.front_default ||
      "";
    const types = pokemon.types.map((t) => t.type.name).join(", ");
    const hp = pokemon.stats[0].base_stat;
    const attack = pokemon.stats[1].base_stat;
    const defense = pokemon.stats[2].base_stat;
    const spAttack = pokemon.stats[3].base_stat;
    const spDefense = pokemon.stats[4].base_stat;
    const speed = pokemon.stats[5].base_stat;
    const height = (pokemon.height * 10) + " cm";
    const weight = (pokemon.weight / 10) + " kg";
    const baseExp = pokemon.base_experience || "N/A";
    const abilities = pokemon.abilities
      .map((a) => a.ability.name)
      .join(", ");

    // Display pokemon card with detailed information
    showContainer.innerHTML = `
      <div class="card-container">
        <div class="container-character-image">
          <img src="${imageUrl}" alt="${pokeName}" onerror="this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png'" />
        </div>
        <div class="character-name">#${pokemon.id} ${pokeName}</div>
        <div class="character-description">
          <p><strong>Types:</strong> <span style="color: #fbbf24">${types}</span></p>
          <p><strong>Abilities:</strong> ${abilities}</p>
          <p><strong>Height:</strong> ${height}</p>
          <p><strong>Weight:</strong> ${weight}</p>
          <p><strong>Base Experience:</strong> ${baseExp}</p>

          <h3 style="margin-top: 15px; color: #4ade80;">Base Stats</h3>
          <p><strong>HP:</strong> ${hp}</p>
          <p><strong>Attack:</strong> ${attack}</p>
          <p><strong>Defense:</strong> ${defense}</p>
          <p><strong>Sp. Attack:</strong> ${spAttack}</p>
          <p><strong>Sp. Defense:</strong> ${spDefense}</p>
          <p><strong>Speed:</strong> ${speed}</p>
        </div>
      </div>
    `;
  } catch (error) {
    console.error("Error:", error);
    showContainer.innerHTML = "<p style='color:#fff'>Error fetching Pokemon data</p>";
  }
});

// Load a random Pokemon on page load
window.onload = async () => {
  await loadAllPokemonNames();
  try {
    // Fetch a random Pokemon (first 151)
    const randomId = Math.floor(Math.random() * 151) + 1;
    const response = await fetch(`${BASE_URL}/pokemon/${randomId}`);
    const data = await response.json();

    if (data.name) {
      const displayName = data.name[0].toUpperCase() + data.name.slice(1);
      input.value = displayName;
      pokemonCache[data.name.toLowerCase()] = data;
    }
  } catch (error) {
    console.error("Error loading initial pokemon:", error);
  }
};
