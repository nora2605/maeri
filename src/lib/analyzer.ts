import entries from "../assets/dict.json";
import { DictionaryEntry, WordType } from "./words";

const DICT = entries as DictionaryEntry[];

export function nameFlexation(i: number, wordType: WordType) {
    if (wordType === "Noun" || wordType === "Pronoun") {
        return ["Nom.", "Acc.", "Dat.", "Thm.", "Pss."][Math.floor(i / 3)] + " " +
            ["Nem.", "Sg.", "Pl."][i % 3];
    }
    else if (wordType === "Verb") {
        return [
            "Post-Ft.", "Ft.", "Pre-Ft.",
            "Prs.",
            "Post-Past", "Past", "Pre-Past"
        ][2 * Math.floor(i / 5) + (i % 5 >= 2 ? 1 : 0)] + " " +
        ["Ind.", "Hyp.", "Imp."][i % 5 - (i % 5 >= 2 ? 2 : 0)];
    }
    else if (wordType === "Adjective") {
        return ["Pos.", "Cmp.", "Sup.", "Neg."][i];
    }
    else return "";
}

function resolveToken(t: string): ({entry: DictionaryEntry, flexation: number|undefined}|undefined)[] {
    let lit = DICT.find(e => e.literal === t);
    if (lit) {
        let fi = lit.flexations.length > 0 ? lit.flexations.indexOf(t) : undefined;
        return [{ entry: lit, flexation: fi }];
    }
    let f = DICT.map(e => ({entry: e, flexation: e.flexations.indexOf(t)})).filter(e => e.flexation >= 0)[0];
    if (f) return [{ entry: f.entry, flexation: f.flexation }];
    
    let conc = breakUp(t);
    if (conc) return conc;

    return [undefined];
}

function breakUp(t: string) {
    let prefix = DICT.find(e => t.startsWith(e.literal) && e.wordType === "Affix");
    if (prefix)
        return [{ entry: prefix, flexation: undefined }, ...resolveToken(t.slice(prefix.literal.length))];
    let suffix = DICT.find(e => t.endsWith(e.literal) && e.wordType === "Affix");
    if (suffix)
        return [...resolveToken(t.slice(0, t.length - suffix.literal.length)), { entry: suffix, flexation: undefined }];
    return [undefined];
}

export function analyzeSentence(text: string) {
    let tokens = text.replace(/[\.,-\s\n!\?]+/g, " ").split(" ").map(s => s.trim()).filter(s => s.length > 0);
    let words = tokens.map(t => resolveToken(t.toLowerCase()));

    return words.flat();
}