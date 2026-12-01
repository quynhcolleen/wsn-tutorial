<script lang="ts">
  let { kind, reading = '', cells, deviceId = '' }: {
    kind: 'home' | 'sensor' | 'relay'; reading?: string; cells?: number; deviceId?: string
  } = $props();
  const shortId = $derived(deviceId.length === 1 ? deviceId : '');
</script>

{#snippet gauge(x: number, y: number)}
  {#if cells !== undefined}
    <g transform={'translate(' + x + ' ' + y + ')'} stroke="none">
      <rect x="0" y="0" width="32" height="11" rx="2" fill="#293a40"/>
      {#each [0,1,2,3] as n}
        <rect x={3 + 7*n} y="2" width="5" height="7" rx=".7" fill={cells > n ? '#eec76d' : '#536064'}/>
      {/each}
    </g>
  {/if}
{/snippet}

{#if kind === 'home'}
  <svg class="instrument-art house-art" viewBox="0 0 176 140" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="87" cy="129" rx="78" ry="7" fill="#7e7153" opacity=".24"/>
    <g stroke="#514a43" stroke-width="1.6">
      <path d="m12 122 98 7 52-19-7 8-46 18-96-8z" fill="#ae9b83"/>
      <path d="m17 72 43-41 48 40v57l-91-7z" fill="#f5e0b9"/>
      <path d="m108 71 45-17v56l-45 18z" fill="#d9be97"/>
      <path d="m18 75 44-37 44 36v5L61 43 20 80z" fill="#dfc5a1" stroke="none"/>
      <path d="m7 73 51-49 8-1 51 47-9 6-47-42-46 44z" fill="#b5684e"/>
      <path d="m59 24 44-12 58 40-44 18z" fill="#cc8464"/>
      <path d="m117 70 44-18 1 6-47 18-7 0z" fill="#905b49"/>
      <g stroke="#aa6a52" stroke-width="1"><path d="m72 36 45-15m-31 26 45-17m-31 28 47-18m-67-22 54 41m-39-45 55 39"/></g>
      <path d="m117 28 0-17 10-3 7 4v26z" fill="#a58874"/>
      <path d="m117 11 8 5 9-4m-9 4v16" stroke-width="1"/>
      <path d="m113 11 11 6 14-5-11-7z" fill="#c4a58a"/>
      <path d="m27 87 20 1v20l-20-1z" fill="#707f97"/>
      <path d="m37 88 0 19m-9-10 19 1" stroke="#e7d3b6" stroke-width="2.3"/>
      <path d="m52 124 1-25 16 1v25" fill="#8f7359"/><circle cx="65" cy="113" r="1" fill="#f2cc85" stroke="none"/>
      <path d="m124 83 15-6v21l-15 6z" fill="#85959b"/>
      <path d="m132 80 0 20m-7-7 13-5" stroke="#d5c4a3" stroke-width="1.8"/>
      <rect x="60" y="75" width="44" height="20" rx="2.3" fill="#475052"/>
      <rect x="63" y="78" width="38" height="14" rx="1" fill="#2f4248" stroke="none"/>
      <path d="m18 116 88 7m7-1 10-4m22-8 8-3" stroke="#bca683" stroke-width="1.1"/>
      <path d="m28 61 0-21m-9 0 9 2 11-4m-19-2 8 2 10-4" stroke="#505c66"/>
    </g>
    <text x="82" y="88.7" text-anchor="middle" fill="#fff1c5" font-size="10.3" font-weight="bold">{reading || '– –'}</text>
  </svg>
{:else if kind === 'sensor'}
  <svg class="instrument-art sensor-art" viewBox="0 0 88 128" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="44" cy="121" rx="26" ry="4.5" fill="#7e7153" opacity=".26"/>
    <g stroke="#454958" stroke-width="1.8">
      <path d="m37 77 14 0-2 42-7 5-5-5z" fill="#b6a38c"/><path d="m43 80 0 38" stroke="#887865"/>
      <path d="m52 26 7-17" stroke-width="3"/><circle cx="59" cy="8" r="2.5" fill="#e0ad76"/>
      <path d="m17 32 8-6 42-3 6 6v50l-8 7-46-1-3-4z" fill="#aeb7c6"/>
      <path d="m17 33 5-4 40-2 5 4v48l-5 6-41 0-5-5z" fill="#efeadb"/>
      <path d="m63 29 5-4m0 11 5-4m-8 48 6-4" stroke-width="1.1"/>
      <rect x="21" y="39" width="40" height="22" rx="2.6" fill="#596778"/>
      <rect x="23" y="41" width="36" height="18" rx="1" fill="#304554" stroke="none"/>
      {#if cells === undefined}
        <path d="m32 69 0 5a4 4 0 1 0 4 0v-9a2 2 0 0 0-4 0v4z" fill="#cf8069" stroke-width="1.2"/>
        <path d="M43 68h10m-10 4h7m-7 4h5" stroke="#999d96" stroke-width="1.4"/>
      {/if}
      <path d="m21 34 2-.1m36-.9 1-.1m-40 47h2m37 0h1" stroke-width="1.6"/>
    </g>
    {@render gauge(25,66)}
    <text x="41" y="54.5" text-anchor="middle" fill="#fff0bd" font-size={reading.length > 5 ? 8.3 : 10.6} font-weight="bold">{reading || shortId || '– –'}</text>
  </svg>
{:else}
  <svg class="instrument-art relay-art" viewBox="0 0 90 116" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="45" cy="108" rx="30" ry="5" fill="#7e7153" opacity=".25"/>
    <g stroke="#4e4d49" stroke-width="1.8">
      <path d="m36 81 14-2 1 24-8 5-6-2z" fill="#ac9a83"/><path d="M43 83v21" stroke="#877965"/>
      <path d="m48 42 3-26 4-12" stroke-width="3"/><circle cx="55.5" cy="4" r="2.5" fill="#d39a66"/>
      <path d="m20 48 11-6 35-1 8 6-1 32-11 7-37-1-5-5z" fill="#af8765"/>
      <path d="m18 49 5-4 36-1 5 5-1 31-4 5-35-1-6-4z" fill="#d8ae7d"/>
      {#if reading && cells !== undefined}
        <rect x="23" y="49" width="35" height="11" rx="1.5" fill="#374849" stroke="none"/>
        <text x="41" y="57.5" text-anchor="middle" stroke="none" fill="#fff0bd" font-size="8" font-weight="bold">{reading}</text>
      {:else}
        <path d="m26 54 28-.5" stroke="#876c55" stroke-width="2"/>
      {/if}
      {#if cells === undefined && !reading}
        <path d="m26 63 14 .2m-14 4 14 .2m-14 4 14 .2" stroke="#7f6a59"/>
        <circle cx="52" cy="68" r="4" fill="#e4cc86"/>
      {/if}
      <path d="m66 53 6-4m-6 10 5-3m-6 10 6-3" stroke-width="1.1"/>
    </g>
    {#if reading && cells === undefined}
      <rect x="24" y="60" width="34" height="14" rx="2" fill="#374849"/>
      <text x="41" y="70.5" text-anchor="middle" fill="#fff0bd" font-size="8.6" font-weight="bold">{reading}</text>
    {:else}
      {@render gauge(24,61)}
    {/if}
  </svg>
{/if}
