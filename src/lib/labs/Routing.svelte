<script lang="ts">
  import { choosePath, createRoute, format, gearScore, pathCost, paths, sendRoute, usable } from '../lesson-model.js';
  import Button from '../ui/Button.svelte';
  import Icon from '../ui/Icon.svelte';
  import Lab from '../ui/Lab.svelte';
  import NetworkScene from '../ui/NetworkScene.svelte';

  let { active }: { active: boolean } = $props();
  type Point = [number, number];
  type Link = [Point, Point];
  type Route = ReturnType<typeof createRoute>;
  type Flight = { before: Route; after: Route; path: string[]; hopsDone: number };
  const point: Record<string, Point> = { A: [14, 45], B: [50, 24], C: [33, 70], D: [66, 70], H: [86, 45] };
  const pathLinks = (path?: string[]): Link[] => path?.slice(1).map((node, i) => [point[path[i]], point[node]]) ?? [];
  const links = paths.flatMap(pathLinks);
  const label = (node: string) => node === 'H' ? 'Nhà' : node;
  const itinerary = (path: string[]) => path.map(label).join(' → ');
  const relayPath = (id: string) => paths.findIndex(path => path.slice(1, -1).includes(id));
  const relayNames = ['B', 'C và D'];

  let scene: ReturnType<typeof NetworkScene>;
  const rules = [
    { id: 'short', label: 'Đi ít chặng nhất', name: 'Shortest-hop' },
    { id: 'mte', label: 'Tốn ít năng lượng nhất', name: 'MTE' },
    { id: 'aodv', label: 'Hỏi đường khi cần', name: 'AODV rút gọn' },
    { id: 'gear', label: 'Cân nhắc pin và khoảng cách', name: 'GEAR-based' }
  ];
  let mode = $state('manual');
  let protocol = $state('short');
  let strategy = $derived(mode === 'manual' ? 'manual' : protocol);
  let alpha = $state(0.5);
  let route = $state(createRoute());
  let selected = $state<number | null>(null);
  let playing = $state(false);
  let flight = $state<Flight | null>(null);

  let latest = $derived(route.log.at(-1));
  let transfer = $derived(flight?.after.log.at(-1));
  let busy = $derived(playing || !!flight);
  let finished = $derived(route.log.length >= 2);
  let next = $derived.by(() => {
    if (finished) return undefined;
    if (strategy !== 'manual') return choosePath(route, strategy, alpha);
    if (selected === null || !usable(route, paths[selected])) return undefined;
    return paths[selected];
  });
  let plannedPath = $derived(flight?.path ?? (playing ? undefined : next));
  let actualPath = $derived(flight ? transfer?.traveled.slice(0, flight.hopsDone + 1) : latest?.traveled);
  let charge = $derived(flight ? (transfer?.hops[flight.hopsDone - 1]?.charge ?? flight.before.charge) : route.charge);
  let holder = $derived(actualPath?.at(-1) ?? 'A');
  let lastDelivery = $derived(route.log.reduce((last, item, index) => item.delivered ? index + 1 : last, 0));
  let canPick = $derived(strategy === 'manual' && !finished && !busy);
  let reason = $derived.by(() => {
    if (strategy === 'manual' || finished) return '';
    const exhausted = Object.keys(route.charge).filter(id => route.charge[id] === 0);
    if (exhausted.length && next) return `${exhausted.join(', ')} đã cạn pin. Chỉ còn một đường từ A về nhà.`;
    if (strategy === 'short') return 'Qua B cần hai lần gửi. Qua C và D cần ba lần.';
    if (strategy === 'mte') return `Tính cả phát và thu, đường qua B tốn ${format(pathCost(paths[0]), 1)} µJ. Đường qua C và D tốn ${format(pathCost(paths[1]), 1)} µJ.`;
    if (strategy === 'aodv') return route.cached && usable(route, route.cached)
      ? 'A dùng lại đường đã tìm được vì các máy trên đường này vẫn còn pin.'
      : 'A hỏi đường đến nhà. Trong ví dụ này, lời hỏi qua B đến trước nên nhà trả lời qua B.';
    if (strategy === 'gear') return `A ưu tiên máy có điểm thấp hơn. Với mức pin được báo gần nhất, B được ${format(gearScore('B', alpha), 3)} điểm và C được ${format(gearScore('C', alpha), 3)} điểm.`;
    return '';
  });

  function pick(index: number) {
    if (canPick && index >= 0 && usable(route, paths[index])) selected = index;
  }

  function reset() {
    scene.stop();
    scene.clearRecording();
    flight = null;
    route = createRoute();
    selected = null;
  }

  function send(click: MouseEvent) {
    if (click.detail > 1 || !active || busy || !next) return;
    const before = route;
    const path = next;
    const after = sendRoute(before, path, strategy);
    if (after === before) return;
    const result = after.log.at(-1)!;
    flight = { before, after, path, hopsDone: 0 };
    void scene.send(pathLinks(result.traveled), index => {
      if (flight) flight.hopsDone = index + 1;
    }, () => {
      flight = null;
      route = after;
      selected = null;
    });
  }
</script>

<Lab title="Gửi hai gói từ A về nhà" label="Ví dụ minh họa">
  {#snippet evidence()}
    <div class="lab-scene-wrap">
      <div class="scene-topline">
        <span>{flight ? `Đang gửi gói ${flight.before.log.length + 1}` : 'Mạng năm nút'}</span>
        <span class="numeric">{route.log.length} / 2 gói đã gửi</span>
      </div>
      <NetworkScene
        bind:this={scene} bind:playing {active} {links} planned={pathLinks(plannedPath)} traveled={pathLinks(actualPath)}
        label="Bản đồ từ A về nhà. Đường trên qua B, đường dưới qua C và D."
        onNode={(id: string) => pick(relayPath(id))}
        nodes={['A', 'B', 'C', 'D', 'H'].map(id => {
          const index = relayPath(id);
          return {
            id, point: point[id], label: label(id), icon: id === 'H' ? 'home' : id === 'A' ? 'sensor' : 'relay',
            cells: id === 'H' ? undefined : Math.ceil(charge[id] / 250),
            reading: id === 'H' && lastDelivery ? `Gói ${lastDelivery}` : undefined,
            state: `${id === 'H' ? 'node-home' : !charge[id] ? 'node-empty' : id === 'A' ? 'node-sensor' : 'node-relay'} ${holder === id ? 'node-active' : ''}`,
            selected: index >= 0 && plannedPath?.includes(id),
            pickLabel: canPick && index >= 0 && usable(route, paths[index]) ? `Nút ${id}, chọn đường qua ${relayNames[index]}` : undefined
          };
        })}
      />
    </div>
    <div class="route-legend"><span><i></i>Đường dự kiến</span><span><i></i>Đường gói đã đi</span></div>
    <dl class="readouts routing-readouts">
      {#each ['A', 'B', 'C', 'D'] as id}
        <div class:depleted={charge[id] === 0}>
          <dt>Pin {id}</dt>
          <dd>{format(charge[id], 0)} µJ</dd>
          <span class="charge-meter" aria-hidden="true"><i style:transform={`scaleX(${charge[id] / 1000})`}></i></span>
        </div>
      {/each}
    </dl>
  {/snippet}
  <div class="lab-body route-controls">
    <fieldset class="mode-picker" disabled={busy}>
      <legend>Cách chọn đường</legend>
      <div class="mode-options">
        <label><input type="radio" name="route-mode" value="manual" bind:group={mode} onchange={reset} /><span>Tự chọn đường</span></label>
        <label><input type="radio" name="route-mode" value="auto" bind:group={mode} onchange={reset} /><span>Để mạng chọn</span></label>
      </div>
    </fieldset>

    {#if mode === 'auto'}
      <fieldset class="rule-picker" disabled={busy}>
        <legend>Mạng sẽ chọn theo quy tắc nào?</legend>
        <div class="rule-options">
          {#each rules as rule (rule.id)}
            <label>
              <input type="radio" name="route-protocol" value={rule.id} bind:group={protocol} onchange={reset} />
              <span>{rule.label}</span><small>{rule.name}</small>
            </label>
          {/each}
        </div>
      </fieldset>
      {#if protocol === 'gear'}
        <div class="weight-field">
          <label for="alpha" class="range-label">Trọng số khoảng cách (alpha)<output for="alpha">{format(alpha)}</output></label>
          <input id="alpha" type="range" min="0" max="1" step=".05" disabled={busy} bind:value={alpha} oninput={reset} />
          <div class="weight-labels" aria-hidden="true"><span>0 ưu tiên pin</span><span>1 ưu tiên gần nhà</span></div>
        </div>
      {/if}
    {:else if !finished}
      <fieldset disabled={busy}>
        <legend>Gói {route.log.length + 1} đi đường nào?</legend>
        <p class="path-hint">Chọn đường bên dưới hoặc chạm vào máy chuyển tiếp trên bản đồ.</p>
        <div class="path-choices">
          {#each paths as path, index}
            {@const empty = path.find(id => charge[id] === 0)}
            <label class:unavailable={!!empty}>
              <input type="radio" name="manual-route" value={index} checked={selected === index} disabled={!usable(route, path)} onchange={() => pick(index)} />
              <span>{itinerary(path)}</span><small>{empty ? empty + ' đã cạn pin' : (path.length - 1) + ' chặng'}</small>
            </label>
          {/each}
        </div>
      </fieldset>
    {/if}

    <div class="route-action">
      <div class="route-status" aria-live="polite" aria-atomic="true">
        {#if flight && transfer}
          <strong>Gói {flight.before.log.length + 1} đang truyền</strong>
          <p>{itinerary(actualPath ?? ['A'])} ({flight.hopsDone}/{transfer.hops.length} chặng)</p>
        {:else if finished}
          <strong>Đã gửi đủ hai gói</strong>
        {:else if mode === 'auto' && next}
          <strong>Đường dự kiến</strong>
          <p class="preview-path">{itinerary(next)}</p>
          <p>{reason}</p>
        {/if}
      </div>
      {#if route.log.length && !busy}
        <p class="restart-hint">Đổi thiết lập chọn đường sẽ bắt đầu lại từ gói 1 với mức pin ban đầu.</p>
      {/if}
      <div class="actions">
        {#if !finished}
          <Button disabled={busy || !next} onclick={send}><Icon name="play" size={15} />Gửi gói {route.log.length + 1}</Button>
        {/if}
        {#if route.log.length || busy || selected !== null}
          <Button variant="ghost" onclick={reset}>Làm lại</Button>
        {/if}
      </div>
    </div>
    {#if route.log.length > 0}
      <ol class="packet-log" aria-label="Kết quả gửi gói" aria-live="polite" aria-relevant="additions">
        {#each route.log as result, index}
          <li>
            <Icon name={result.delivered ? 'check' : 'alert'} size={18} />
            <div>
              <strong>Gói {index + 1} {result.delivered ? 'đã đến nhà' : `dừng ở ${label(result.holder)}`}</strong>
              <p>{itinerary(result.traveled)} ({result.hops.length} chặng)</p>
              {#if result.deaths.length > 0}
                <p class="depleted-note">{result.deaths.join(', ')} cạn pin {result.delivered ? 'sau khi chuyển gói.' : 'trong lần truyền này.'}</p>
              {/if}
            </div>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
</Lab>

<style>
  .route-controls { gap: 1.2rem; }
  .route-controls legend { font-size: .98rem; margin-bottom: .55rem; }
  .mode-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .25rem; padding: .25rem; border-radius: .6rem; background: #efece6; }
  .mode-options label, .rule-options label, .path-choices label { display: flex; align-items: center; min-width: 0; gap: .6rem; min-height: 2.75rem; line-height: 1.35; cursor: pointer; }
  .mode-options label { justify-content: center; padding: .4rem .3rem; border: 1px solid transparent; border-radius: .4rem; font-size: .875rem; font-weight: 600; }
  .mode-options label:has(:checked) { color: var(--blue-ink); border-color: #acb4c8; background: var(--color-card); }
  .route-controls input[type='radio'] { width: 1rem; height: 1rem; flex: none; accent-color: var(--blue-ink); }
  .rule-options, .path-choices { display: grid; gap: .35rem; }
  .rule-options label, .path-choices label { flex-wrap: wrap; padding: .55rem .7rem; border: 1px solid var(--color-border); border-radius: .4rem; font-size: .9rem; }
  .rule-options label:has(:checked), .path-choices label:has(:checked) { background: var(--surface-blue); border-color: var(--blue-ink); }
  .rule-options small, .path-choices small { margin-inline-start: auto; color: var(--color-muted-foreground); font-size: .78rem; }
  .path-choices label.unavailable { cursor: default; background: var(--surface-soft); color: var(--color-muted-foreground); }
  fieldset:disabled label { cursor: default; }
  .path-hint { font-size: .875rem; margin: -.2rem 0 .6rem; }
  .weight-labels { display: flex; justify-content: space-between; gap: .75rem; font-size: .8125rem; color: var(--color-muted-foreground); }
  .route-action { display: grid; gap: .7rem; }
  .route-status:empty { display: none; }
  .route-status { padding-inline-start: .8rem; border-inline-start: 2px solid #a5aac0; }
  .route-status strong { font-size: .875rem; }
  .route-status .preview-path { color: var(--blue-ink); font-weight: 650; margin-block: .1rem .25rem; }
  .route-status p, .packet-log p { font-size: .875rem; }
  .restart-hint { font-size: .8rem; }
  .packet-log { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,13rem),1fr)); gap: .75rem; margin: 0; padding: 0; list-style: none; }
  .packet-log li { display: flex; align-items: flex-start; gap: .5rem; border-inline-start: .1875rem solid var(--teal); padding: .625rem .75rem; background: var(--teal-soft); }
  .packet-log :global(.icon) { margin-top: .2rem; color: var(--teal); }
  .packet-log p.depleted-note { color: var(--ochre); font-weight: 600; }
</style>
