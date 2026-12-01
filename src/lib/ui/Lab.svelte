<script lang="ts">
  import Card from './Card.svelte';
  import type { Snippet } from 'svelte';
  let { title, label, evidence, children }: {
    title: string; label?: string; evidence: Snippet; children: Snippet
  } = $props();
</script>

<Card role="region" class="lab" aria-label={title}>
  <div class="lab-workspace">
    <div class="lab-evidence">
      <header class="lab-header"><h2>{title}</h2>{#if label}<span>{label}</span>{/if}</header>
      {@render evidence()}
    </div>
    <div class="lab-task">{@render children()}</div>
  </div>
</Card>
