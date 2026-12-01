<script lang="ts">
  let { name, size = 18 }: { name: string; size?: number } = $props();
</script>

<svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" class="icon">
  {#if name === 'network'}
    <path d="M12 7v4m0 0-7 4m7-4 7 4"/><circle cx="12" cy="5" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="19" cy="17" r="2"/>
  {:else if name === 'book'}
    <path d="M12 7v14M3 18V5a8 8 0 0 1 9 2 8 8 0 0 1 9-2v13a8 8 0 0 0-9 3 8 8 0 0 0-9-3Z"/>
  {:else if name === 'list'}
    <path d="M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11"/>
  {:else if name === 'arrow-right'}
    <path d="M5 12h14m-6-6 6 6-6 6"/>
  {:else if name === 'arrow-left'}
    <path d="M19 12H5m6-6-6 6 6 6"/>
  {:else if name === 'chevron-right'}
    <path d="m9 6 6 6-6 6"/>
  {:else if name === 'chevron-down'}
    <path d="m6 9 6 6 6-6"/>
  {:else if name === 'code'}
    <path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>
  {:else if name === 'x'}
    <path d="m6 6 12 12M18 6 6 18"/>
  {:else if name === 'check'}
    <path d="m5 12 4 4L19 6"/>
  {:else if name === 'alert'}
    <circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/>
  {:else if name === 'play'}
    <path d="M8 5v14l11-7Z"/>
  {:else if name === 'reset'}
    <path d="M3 12a9 9 0 1 1 2 5.7M3 5v7h7"/>
  {:else if name === 'sensor'}
    <path d="M14 14.6V6a2 2 0 0 0-4 0v8.6a4 4 0 1 0 4 0ZM12 11v6"/><path d="M17 6h2m-2 4h2"/>
  {:else if name === 'relay'}
    <rect x="5" y="13" width="14" height="7" rx="2"/><path d="M9 17h.01m3 0h.01M12 13V9m-3 0a3 3 0 0 1 6 0M6 8a6 6 0 0 1 12 0"/>
  {:else if name === 'home'}
    <path d="m3 11 9-7 9 7M5 10v10h14V10"/><rect x="9" y="12" width="6" height="4" rx="1"/>
  {/if}
</svg>
