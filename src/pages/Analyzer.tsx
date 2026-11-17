import { Meta, Title } from "@solidjs/meta";
import { Component, createSignal, For, Show } from "solid-js";
import { analyzeSentence, nameFlexation } from "../lib/analyzer";
import { DictionaryEntry, idFromEntry } from "../lib/words";
import { getWTClass } from "./Lexicon";

const WordCard = (props: { w: { entry: DictionaryEntry, flexation: number|undefined }|undefined }) => {
  const w = props.w;

  return (
    <div>
      <a class="w-full" href={w?`/entry/${idFromEntry(w!.entry)}`:""}>
        <div class={`rounded-box border p-3 ${w?.entry ? getWTClass(w.entry.wordType) : "bg-neutral-100 border-neutral-200"}`}>
          <Show when={w} fallback={"No match found"}>
            <Show
              when={w!.flexation !== undefined}
              fallback={<p>{w!.entry.literal}</p>}
            >
              <p>{w!.entry.flexations[w!.flexation!]} ({nameFlexation(w!.flexation!, w!.entry.wordType)} of {w!.entry.literal})</p>
            </Show>
            <p class="text-sm">Meaning: {w!.entry.definitions.join(" / ")}</p>
          </Show>
        </div>
      </a>
    </div>
  );
};

const Analyzer: Component = () => {
  let [input, setInput] = createSignal("");
  let [result, setResult] = createSignal<({entry: DictionaryEntry, flexation: number|undefined}|undefined)[]>([]);

  let analyze = () => {
    setResult(analyzeSentence(input()));
  };

  return (
    <div class="flex flex-col items-center gap-2 w-full">
      <Title>Maeri: Analyzer</Title>
      <Meta name="og:title" content="Maeri: Analyzer" />
      <Meta name="og:description" content="Find meaning..." />
      <h1 class="text-2xl sm:text-3xl">Analyzer</h1>
      <p class="text-sm text-center opacity-70">It just looks up more word forms at once and resolves affixes... no correctness guarantee, syntax knowledge required.</p>
      <div class="rounded-box border p-3 flex flex-col gap-2 md:w-3xl">
        <label class="label">Sentence</label>
        <textarea
          class="textarea w-full min-h-24"
          placeholder="e.g. marin pi maerim"
          value={input()}
          onInput={e => setInput(e.target.value)}
          onKeyDown={e => {if (e.key === "Enter" && e.ctrlKey) {
            e.preventDefault();
            analyze();
          }}}
        />
        <div class="flex items-center justify-end gap-2">
          <button
            type="button"
            class="btn"
            onClick={analyze}
          >Analyze</button>
        </div>
      </div>
      <Show when={result().length > 0}>
        <div class="flex flex-wrap gap-2">
          <For each={result()!}>{w => <WordCard w={w} />}</For>
        </div>
      </Show>
    </div>
  );
}

export default Analyzer;