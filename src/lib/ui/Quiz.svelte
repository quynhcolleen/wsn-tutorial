<script lang="ts">
  import { tick } from 'svelte';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';

  type Answer = { label: string; correct: boolean; detail: string };
  let {
    question, answers, oncontinue, continueLabel = 'Tiếp tục'
  }: {
    question: string;
    answers: Answer[];
    oncontinue?: () => unknown;
    continueLabel?: string;
  } = $props();

  const id = $props.id();
  let choice = $state<number>();
  let submitted = $state(false);
  let continuing = $state(false);
  let result = $derived(submitted && choice !== undefined ? answers[choice] : undefined);
  let options: HTMLFieldSetElement;
  let feedback = $state<HTMLParagraphElement>();

  export function focus() {
    options?.querySelector('input')?.focus();
  }

  async function check() {
    if (submitted || choice === undefined) return;
    submitted = true;
    await tick();
    feedback?.focus();
  }

  async function retry() {
    submitted = false;
    choice = undefined;
    await tick();
    focus();
  }

  async function proceed() {
    if (!result?.correct || !oncontinue || continuing) return;
    continuing = true;
    try {
      await oncontinue();
    } finally {
      continuing = false;
    }
  }
</script>

<div class="quiz">
  <fieldset bind:this={options} disabled={submitted}>
    <legend class="quiz-title">{question}</legend>
    <div class="answer-options">
      {#each answers as option, i}
        <label class="answer-option" class:chosen={choice === i}>
          <input type="radio" name={id} value={i} bind:group={choice} />
          <span>{option.label}</span>
        </label>
      {/each}
    </div>
  </fieldset>
  {#if result}
    <p bind:this={feedback} tabindex="-1" class={['feedback', result.correct ? 'feedback--success' : 'feedback--warning']}>
      <Icon name={result.correct ? 'check' : 'alert'} />
      <span><strong>{result.correct ? 'Đúng rồi.' : 'Chưa đúng.'}</strong> {result.detail}</span>
    </p>
    <div class="actions">
      {#if result.correct && oncontinue}
        <Button onclick={(event) => { if (event.detail < 2) void proceed(); }} aria-disabled={continuing}>{continueLabel}<Icon name="arrow-right" size={16} /></Button>
      {:else}
        <Button variant="outline" onclick={retry}><Icon name="reset" size={16} />{result.correct ? 'Làm lại câu hỏi' : 'Thử lại'}</Button>
      {/if}
    </div>
  {:else}
    <div class="actions">
      <Button onclick={check} disabled={choice === undefined}>Kiểm tra đáp án</Button>
    </div>
  {/if}
</div>

<style>
  .quiz-title { padding: 0; margin-bottom: .65rem; font-size: 1rem; line-height: 1.45; }
  .answer-options { display: grid; max-width: 40rem; border-top: 1px solid var(--color-border); }
  .answer-option {
    display: flex; align-items: center; gap: .75rem; min-height: 3rem;
    padding: .6rem .75rem; border-bottom: 1px solid var(--color-border);
    background: transparent; color: var(--color-foreground); cursor: pointer;
    font-size: .9rem; line-height: 1.45;
  }
  .answer-option input { width: 1rem; height: 1rem; flex: 0 0 auto; accent-color: var(--color-primary); }
  .answer-option.chosen { background: var(--surface-blue); }
  @media (hover: hover) {
    fieldset:enabled .answer-option:not(.chosen):hover { background: var(--surface-soft); }
  }
  :global(html:not([data-pointer-focus])) .answer-option:has(input:focus-visible) { outline: 2px solid var(--color-primary); outline-offset: 2px; }
  fieldset:disabled .answer-option { cursor: default; }
  .quiz :global(.button[aria-disabled="true"]) { opacity: .65; cursor: wait; }
</style>
