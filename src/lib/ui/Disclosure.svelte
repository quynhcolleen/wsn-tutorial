<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  let { title, children }: { title: string; children: Snippet } = $props();
</script>

<details class="disclosure" data-slot="collapsible">
  <summary data-slot="collapsible-trigger">{title}<Icon name="chevron-down" /></summary>
  <div class="disclosure-body">{@render children()}</div>
</details>
