<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import Instrument from './Instrument.svelte';
  import Icon from './Icon.svelte';

  type Point = [number, number];
  type Link = [Point, Point];
  type Device = { id: string; label: string; point: Point; icon?: string; state?: string; value?: string;
    reading?: string; cells?: number; pickLabel?: string; selected?: boolean };
  type Recording = { path: Link[]; blocked: boolean; payload: string; summary: string };
  let {
    nodes, links = [], planned = [], traveled = [], label, active = true, editableNode, onDrag,
    lowRange = false, arcLinks = false, sceneKind = 'field', playing = $bindable(false), onNode, distances = []
  }: {
    nodes: Device[]; links?: Link[]; planned?: Link[]; traveled?: Link[]; label: string; active?: boolean;
    editableNode?: string; onDrag?: (percent: number) => void; lowRange?: boolean; arcLinks?: boolean;
    distances?: { from: number; to: number; label: string }[];
    sceneKind?: 'garden' | 'field'; playing?: boolean; onNode?: (id: string) => void;
  } = $props();

  let scene: HTMLDivElement;
  let packet: HTMLDivElement;
  let current: Animation | undefined;
  let sequence = 0;
  let complete: (() => void) | undefined;
  let reduced: MediaQueryList;
  let saved = $state.raw<Recording>();
  let replaying = $state(false);
  let payload = $state('Gói');
  let reviewed = $state(false);
  let status = $derived(playing ? (replaying ? 'Đang xem lại' : 'Đang truyền gói') : saved?.blocked ? 'Ngoài tầm phát' : 'Đã truyền xong');

  onMount(() => {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => { if (reduced.matches) stop(); };
    reduced.addEventListener('change', change);
    return () => { reduced.removeEventListener('change', change); stop(); };
  });
  $effect(() => { if (!active) untrack(stop); });

  export function stop() {
    sequence++;
    current?.cancel();
    current = undefined;
    playing = false;
    replaying = false;
    const finish = complete;
    complete = undefined;
    finish?.();
  }

  export function clearRecording() { saved = undefined; reviewed = false; }

  async function transport(record: Recording, onHop?: (index: number) => void, onFinish?: () => void, replay = false) {
    const id = ++sequence;
    playing = true;
    replaying = replay;
    payload = record.payload;
    complete = onFinish;
    const animate = active && !reduced?.matches && typeof packet?.animate === 'function';
    const point = ([x,y]: Point) => 'translate3d(' + x * scene.clientWidth / 100 + 'px, ' + y * scene.clientHeight / 100 + 'px, 0)';
    for (const [i, [from, to]] of record.path.entries()) {
      if (animate) {
        current?.cancel();
        current = packet.animate([
          { transform: point(from), opacity: 0 },
          { transform: point(from), opacity: 1, offset: .12 },
          { transform: point(to), opacity: 1, offset: .9 },
          { transform: point(to), opacity: record.blocked ? 0 : 1 }
        ], { duration: 800, easing: 'cubic-bezier(.4,0,.22,1)', fill: 'both' });
        try { await current.finished; } catch { return; }
      }
      if (id !== sequence) return;
      onHop?.(i);
    }
    if (id === sequence) stop();
  }

  export function send(hops: Link[], onHop?: (index: number) => void, onFinish?: () => void, blocked = false) {
    stop();
    const findDevice = (at: Point) => nodes.find(n => n.point[0] === at[0] && n.point[1] === at[1]);
    const source = hops[0] && findDevice(hops[0][0]);
    const labels = hops.map(([,end]) => findDevice(end)?.label ?? 'Giới hạn tầm phát');
    const record: Recording = {
      path: hops.map(([a,b]) => [[...a], [...b]]), blocked, payload: source?.reading || 'Gói',
      summary: [source?.label, ...labels].filter(Boolean).join(' → ')
    };
    reviewed = false;
    saved = record;
    return transport(record, onHop, onFinish);
  }
  function replay() {
    if (!saved || !active || playing) return;
    reviewed = true;
    return transport(saved, undefined, undefined, true);
  }
  function trace([[x,y],[endX,endY]]: Link) {
    if (!arcLinks) return 'M' + x + ' ' + y + 'L' + endX + ' ' + endY;
    const peak = (y + endY) / 2 - Math.abs(endX - x) / 1.35;
    return 'M' + x + ' ' + y + 'Q' + (x + endX) / 2 + ' ' + peak + ' ' + endX + ' ' + endY;
  }
  function kind(n: Device) {
    if (n.icon === 'home' || n.id === 'H' || n.id === 'house') return 'home';
    if (n.icon === 'relay' || n.state?.includes('node-relay') || n.id === 'R') return 'relay';
    return 'sensor';
  }
  function move(event: PointerEvent) {
    if (playing) return;
    const box = scene.getBoundingClientRect();
    if (box.width) onDrag?.((event.clientX - box.left) / box.width * 100);
  }
  function start(event: PointerEvent & { currentTarget: HTMLSpanElement }) {
    if (event.button !== 0 || playing) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    move(event);
  }
</script>

<div bind:this={scene} class="network-scene" class:garden={sceneKind === 'garden'} class:low-range={lowRange} role="group" aria-label={label}>
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" class="network-links">
    {#each links as [from, to]}
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} class="link-base" vector-effect="non-scaling-stroke"/>
    {/each}
    {#each traveled as link}
      <path d={trace(link)} class="link-traveled" fill="none" vector-effect="non-scaling-stroke"/>
    {/each}
    {#each planned as [from, to]}
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} class="link-planned" vector-effect="non-scaling-stroke"/>
    {/each}
  </svg>
  {#each nodes as node (node.id)}
    {@const type = kind(node)}
    <div class={['scene-node', 'device-' + type, node.state]} class:chosen={!!node.selected} style:left={node.point[0] + '%'} style:top={node.point[1] + '%'}>
      {#snippet drawing()}
        <Instrument kind={type} reading={node.reading} cells={node.cells} deviceId={node.id}/>
        <span class="node-caption"><span>{node.label}</span>{#if node.value}<small>{node.value}</small>{/if}</span>
      {/snippet}
      {#if node.pickLabel && onNode}
        <button type="button" class="device-action" aria-label={node.pickLabel} aria-pressed={node.selected} disabled={playing}
          onclick={() => onNode?.(node.id)}>{@render drawing()}</button>
      {:else}
        {@render drawing()}
      {/if}
      {#if node.id === editableNode}
        <span class="drag-handle" aria-hidden="true" onpointerdown={start}
          onpointermove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event); }}></span>
      {/if}
    </div>
  {/each}
  {#each distances as distance}
    <div class="field-distance" aria-hidden="true" style:left={distance.from + '%'} style:width={distance.to - distance.from + '%'}>
      <span>{distance.label}</span>
    </div>
  {/each}
  <div class="packet-position" bind:this={packet} aria-hidden="true"><span>{payload}</span></div>
</div>
{#if saved}
  <div class="scene-playback">
    <span aria-live={active ? 'polite' : 'off'} aria-atomic="true"><i class:busy={playing}></i>{reviewed && saved && !playing ? 'Xem lại đường ' + saved.summary : status}</span>
    <button type="button" disabled={playing || !saved} onclick={replay}><Icon name="reset" size={15}/>Xem lại lượt gửi</button>
  </div>
{/if}
