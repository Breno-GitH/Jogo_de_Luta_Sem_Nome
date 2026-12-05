import type { CharacterData } from "./types";
import { pokemonForms } from "./pokemon-data";
import { pokemonSpecialMoves } from "./pokemon-specials";
import { pokemonArceusMove, pokemonArceusId } from "./pokemon-super";
export const pokemon: CharacterData = {
  ...pokemonForms.pikachu,
  id: "pokemon",
  name: "Ash Ketchum — Treinador Pokémon",
  specialMoves: pokemonSpecialMoves,
  superMoves: { [pokemonArceusId]: pokemonArceusMove },
};
