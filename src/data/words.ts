import content from "./words.generated.json";
import type { WordEntry } from "../types";

export const contentVersion = content.version;
export const words = content.words as WordEntry[];
