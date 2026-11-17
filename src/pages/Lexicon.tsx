import { Component, createMemo, createSignal, For, Show, createEffect } from "solid-js";
import { DictionaryEntry, IdxToLit, WORD_TYPES, WordType, idFromEntry, toLumaha } from "../lib/words";
import entries from "../assets/dict.json";
import { Meta } from "@solidjs/meta";

const PAGE_SIZE = 50;

const EntryCompact: Component<{ entry: DictionaryEntry, highlight: string }> = (props) => {
  const { literal, ipa, wordType, syllables, definitions, flexations } = props.entry;
  return (
    <div>
      <a class="w-full sm:w-auto" href={`entry/${idFromEntry(props.entry)}`}>
        <div class={`border rounded-box w-full p-2 ${getWTClass(wordType)}`}>
          <div class="grid grid-cols-3 sm:flex sm:flex-row sm:justify-start items-baseline sm:space-x-3 *:whitespace-nowrap">
            <h2 class="text-base sm:text-xl text-neutral">{literal}</h2>
            <p class="text-xs text-neutral-600 sm:text-base">{IdxToLit(literal, syllables)}</p>
            <p class="text-xs text-neutral-600 sm:text-base place-self-end sm:place-self-auto">/{ipa}/ {/*<Listen sound={`word/${literal}`} />*/}</p>
            <p class="text-xs text-neutral-600 sm:text-base font-lumaha">{toLumaha(literal)}</p>
            <p class="text-xs text-neutral-600 sm:text-base col-span-2 sm:grow text-right">{wordType}</p>
          </div>
          <Show when={props.highlight !== ""}>
            <p class="text-xs text-neutral-600 sm:text-base">Found Form: {props.highlight}</p>
          </Show>
          <label class="label">Definitions</label>
          <ol class="list">
            <For each={definitions}>{(d, i) => <li class="list-row p-2"><span class="tabular-nums">{i()+1}.</span>{d}</li>}</For>
          </ol>
        </div>
      </a>
    </div>
  );
}

const Lexicon: Component = () => {
  let [query, setQuery] = createSignal("");
  let [effectiveQuery, setEffectiveQuery] = createSignal("");
  let [wordTypeFilter, setWordTypeFilter] = createSignal("All" as ("All" | WordType));
  let [page, setPage] = createSignal(1);
  let currentTimeout: NodeJS.Timeout | undefined = undefined;

  let sortedEntries = entries.toSorted((a, b) => a.literal.localeCompare(b.literal)) as DictionaryEntry[];

  function any<T>(iter: T[], pred: (_:T)=>boolean) {
    let a = false;
    for (let i = 0; i < iter.length; i++) {
      if (pred(iter[i])) { 
        a = true;
        break;
      }
    }
    return a;
  }
  
  function max(iter: number[]) {
    if (iter.length === 0) return 0;
    let a = iter[0];
    for (let i = 1; i < iter.length; i++) {
      a = a > iter[i] ? a : iter[i];
    }
    return a;
  }

  createEffect(() => {
    return query();
  }, q => {
    if (currentTimeout)
      clearTimeout(currentTimeout);
    currentTimeout = setTimeout(() => setEffectiveQuery(q), 150);
  });

  createEffect(() => {
    return [effectiveQuery(), wordTypeFilter()];
  }, (_) => {
    setPage(1);
  });

  let filtered = createMemo(() => {
    let eq = effectiveQuery().toLowerCase();
    let q = eq
      .replace(/zh/g, "ž")
      .replace(/sch/g, "š")
      .replace(/nq/g, "ň")
      .replace(/oy/g, "ö")
      .replace(/uy/g, "ü");
    let wtf = wordTypeFilter();
    let acc: {entry: DictionaryEntry, similarity: number, highlight: string}[] = [];
    if (eq === "") return (
      wtf !== "All" ?
        sortedEntries.filter(e => e.wordType === wtf) :
        sortedEntries
      ).map(e => ({ entry: e, similarity: 1, highlight: "" }));
    sortedEntries.forEach(e => {
      if (wtf !== "All" && e.wordType !== wtf) return;
      let similarity = 0;
      let highlight = "";
      let lq = e.literal.indexOf(q);
      if (lq >= 0) similarity = 1.0 / (2*lq + 1);
      else {
        let hs = 0;
        e.flexations.forEach(f => {
          let fq = f.indexOf(q);
          if (fq < 0) return;
          let fhs = 0.8 / (2*fq + 1);
          if (fhs > hs) { 
            highlight = f;
            hs = fhs;
          }
        });
        similarity = hs;
      }
      if (similarity == 0)
        similarity += max(e.definitions.map(d =>
          d.toLowerCase().includes(eq) ? any(d.toLowerCase().split(", "), df => df.startsWith(eq)) ? 0.9 : 0.4 : 0
        ));
      if (similarity > 0)
        acc.push({ entry: e, similarity, highlight });
    });
    acc.sort((a, b) => b.similarity - a.similarity);
    return acc;
  });

  let pageCount = createMemo(() => Math.max(1, Math.ceil(filtered().length / PAGE_SIZE)));
  let currentPage = createMemo(() => Math.min(page(), pageCount()));
  let visibleEntries = createMemo(() => {
    let start = (currentPage() - 1) * PAGE_SIZE;
    return filtered().slice(start, start + PAGE_SIZE);
  });

  return (
    <div>
      <Meta name="og:title" content="Maeri" />
      <Meta name="og:description" content="Lexicon of the Getriš Language" />
      <div class="flex flex-row items-center">
        <label class="input w-full sm:w-max m-1">
          <svg class="h-[1em] opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <g stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5" fill="none" stroke="currentColor">
              <circle cx="11" cy="11" r="8"></circle>
              <path d="m21 21-4.3-4.3"></path>
            </g>
          </svg>
          <input type="search" required placeholder="Search..." value={query()} onInput={e=>setQuery(e.target.value)} />
        </label>
        <select
          class="select"
          onInput={(e) => setWordTypeFilter(e.target.value as ("All" | WordType))}
        >
          <option>All</option>
          <For each={WORD_TYPES}>{(e) => <option>{e}</option>}</For>
        </select>
      </div>
      <Show when={effectiveQuery() !== ""}>
        <span class="text-neutral-600 text-sm">Results: {filtered().length}</span>
      </Show>
      <Show when={filtered().length > PAGE_SIZE}>
        <div class="flex items-center justify-center gap-2 m-2">
          <button
            type="button"
            class="btn btn-sm"
            disabled={currentPage() <= 1}
            onClick={() => setPage(x => x - 1)}
          >
            Prev
          </button>
          <span class="text-sm tabular-nums">Page {currentPage()} of {pageCount()}</span>
          <button
            type="button"
            class="btn btn-sm"
            disabled={currentPage() >= pageCount()}
            onClick={() => setPage(x => x + 1)}
          >
            Next
          </button>
        </div>
      </Show>
      <div class="sm:flex sm:flex-wrap *:m-1">
        <For each={visibleEntries()}>{e => <EntryCompact entry={e.entry as DictionaryEntry} highlight={e.highlight} />}</For>
      </div>
    </div>
  );
}

export function getWTClass(wordType: WordType): string {
  switch (wordType) {
    case "Noun":
      return "bg-red-100 border-red-200";
    case "Verb":
      return "bg-blue-100 border-blue-200";
    case "Adjective":
      return "bg-green-100 border-green-200";
    case "Adverb":
      return "bg-yellow-100 border-yellow-200";
    case "Conjunction":
    case "Operator":
    case "Preposition":
      return "bg-orange-100 border-orange-200";
    case "Pronoun":
      return "bg-purple-100 border-purple-200";
    case "Affix":
      return "bg-pink-100 border-pink-200";
    case "Exclamation":
    case "Onomatopoeia":
      return "bg-teal-100 border-teal-200";
  }
}

export default Lexicon;