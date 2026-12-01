<script lang="ts">
  import { clockEvents } from '../lesson-model.js';
  import Lab from '../ui/Lab.svelte';
  import Button from '../ui/Button.svelte';
  import Icon from '../ui/Icon.svelte';
  import NetworkScene from '../ui/NetworkScene.svelte';

  let { active }: { active: boolean } = $props();
  type Point = [number, number];
  type Link = [Point, Point];
  const point: Record<string, Point> = { A: [16, 48], B: [50, 48], H: [84, 48] };
  const links: Link[] = [[point.A, point.B], [point.B, point.H]];
  const names: Record<string, string> = { A: 'Nút A', B: 'Nút B', H: 'Nhà' };

  let scene: ReturnType<typeof NetworkScene>;
  let scenario = $state('ok');
  let step = $state(0);
  let inFlight = $state(false);
  let playing = $state(false);
  let events = $derived(clockEvents(scenario));
  let current = $derived(events[step]);
  let upcoming = $derived(events[step + 1]);
  let finished = $derived(step === events.length - 1);
  let hopCount = $derived(current.holder === 'H' ? 2 : current.holder === 'B' ? 1 : 0);
  let relayEmpty = $derived(scenario === 'dead' && current.holder === 'B');
  let where = $derived(finished && scenario === 'ttl' ? 'Đã hủy ở B' : names[current.holder]);

  function eventLabel(index: number) {
    if (index === 0) return 'Tạo gói tại A';
    if (index === 1) return 'A bắt đầu phát';
    if (index === 2) return 'B nhận gói';
    if (index === 3 && scenario === 'ttl') return 'B hủy gói';
    if (index === 3 && scenario === 'dead') return 'B cạn pin';
    return index === 3 ? 'B bắt đầu phát' : 'Nhà nhận gói';
  }

  function next(click: MouseEvent) {
    if (click.detail > 1 || !active || playing || inFlight || !upcoming) return;
    const index = step + 1;
    const from = current.holder;
    const to = upcoming.holder;
    if (from === to) {
      step = index;
      return;
    }

    inFlight = true;
    const arrive = () => { step = index; inFlight = false; };
    void scene.send([[point[from], point[to]]], undefined, arrive);
  }

  function rewind() {
    scene.stop();
    scene.clearRecording();
    inFlight = false;
    step = 0;
  }
</script>

<Lab title="Theo một gói từ A qua B về nhà" label="Theo thiết kế">
  {#snippet evidence()}
    <div class="lab-scene-wrap">
      <div class="scene-topline">
        <span>Gói 4.000 bit</span>
        <span class="numeric">20 m mỗi chặng</span>
      </div>
      <NetworkScene
        bind:this={scene} bind:playing {active} {links}
        label={inFlight ? `Gói đang truyền từ ${current.holder} đến ${names[upcoming.holder]}` : `Sự kiện ${step + 1}. ${current.title}`}
        traveled={links.slice(0, hopCount)}
        planned={inFlight ? [links[hopCount]] : []}
        nodes={['A', 'B', 'H'].map(id => ({
          id, label: names[id], point: point[id],
          icon: id === 'H' ? 'home' : id === 'B' ? 'relay' : 'sensor',
          reading: id === 'H' && current.holder === 'H' ? 'Đã tới' : undefined,
          cells: id === 'B' && relayEmpty ? 0 : undefined,
          state: `${id === 'H' ? 'node-home' : id === 'B' ? (relayEmpty ? 'node-empty' : 'node-relay') : 'node-sensor'} ${current.holder === id ? 'node-active' : ''}`
        }))}
      />
    </div>
    <dl class="readouts clock-readouts">
      <div><dt>Đồng hồ</dt><dd>{current.time} ms</dd></div>
      <div><dt>Vị trí gói</dt><dd>{inFlight ? 'Đang truyền' : where}</dd></div>
      <div><dt>TTL còn lại</dt><dd>{current.ttl} chặng</dd></div>
      <div><dt>Pin đã dùng</dt><dd>{current.energy} µJ</dd></div>
    </dl>
  {/snippet}
  <div class="lab-body clock-fields">
    <div class="field">
      <label for="timeline-case">Tình huống</label>
      <select id="timeline-case" bind:value={scenario} onchange={rewind}>
        <option value="ok">B còn đủ pin</option>
        <option value="ttl">Gói chỉ được đi một chặng</option>
        <option value="dead">B vừa đủ pin để nhận</option>
      </select>
    </div>
  </div>
  <div class="lab-body clock-controls">
    <div class="timeline">
      <div class="timeline-title"><h3>Dòng thời gian</h3><span>Sự kiện {step + 1}/{events.length}</span></div>
      <ol class="milestones" aria-label="Dòng thời gian của gói">
        {#each events as entry, index}
          <li class:past={index < step} class:present={index === step} aria-current={index === step ? 'step' : undefined}>
            <span class="dot" aria-hidden="true"></span>
            <span class="when">{entry.time} ms</span>
            <span class="what">{eventLabel(index)}</span>
          </li>
        {/each}
      </ol>
    </div>

    <div class="event-details" class:delivered={finished && scenario === 'ok'} class:stopped={finished && scenario !== 'ok'} aria-live="polite" aria-atomic="true">
      {#if inFlight}
        <h3>Đang truyền từ {names[current.holder]} đến {names[upcoming.holder]}</h3>
        <p>Khi gói tới nơi, đồng hồ sẽ chuyển từ {current.time} ms đến {upcoming.time} ms.</p>
      {:else}
        <h3>{current.title}</h3>
        <p>{current.description}</p>
      {/if}
    </div>

    <div class="actions clock-actions">
      {#if upcoming}
        <Button onclick={next} disabled={playing || inFlight}>
          <Icon name="play" size={15} />
          <span>{eventLabel(step + 1)} ({upcoming.time} ms)</span>
        </Button>
      {/if}
      <Button onclick={rewind} variant={finished ? 'outline' : 'ghost'}><Icon name="reset" size={15} />Làm lại</Button>
    </div>
  </div>
</Lab>

<style>
  .clock-controls { gap: 1rem; }
  .timeline { container-type: inline-size; }
  .timeline-title { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: .25rem .75rem; margin-bottom: .875rem; }
  .timeline-title span { color: var(--color-muted-foreground); font-size: .8125rem; font-variant-numeric: tabular-nums; }
  .milestones { list-style: none; padding: 0; margin: 0; display: flex; }
  .milestones li { position: relative; display: flex; flex: 1 1 0; flex-direction: column; align-items: flex-start; min-width: 0; gap: .1875rem; color: var(--color-muted-foreground); }
  .milestones li::before { content: ''; position: absolute; inset-block-start: .3125rem; inset-inline: 0; height: 2px; background: var(--color-border); }
  .milestones li:last-child::before { display: none; }
  .milestones .dot { z-index: 1; width: .75rem; height: .75rem; margin-bottom: .1875rem; border-radius: 50%; border: 2px solid #83928c; background: var(--color-card); }
  .milestones .when { font-family: var(--font-mono); font-size: .8125rem; line-height: 1.5; white-space: nowrap; }
  .milestones .what { padding-inline-end: .5rem; font-size: .8125rem; line-height: 1.4; }
  .milestones .past .dot, .milestones .past::before { border-color: var(--teal); background: var(--teal); }
  .milestones .present { color: var(--blue-ink); font-weight: 650; }
  .milestones .present .dot { border-color: var(--blue-ink); background: var(--blue-ink); box-shadow: 0 0 0 3px var(--surface-blue); }
  .event-details { padding: .25rem 0 .25rem 1rem; border-inline-start: .1875rem solid var(--blue-ink); }
  .event-details p { margin-top: .25rem; }
  .event-details.delivered { border-color: var(--teal); }
  .event-details.stopped { border-color: var(--ochre); }
  .clock-fields .field { grid-template-columns: 1fr; }
  .clock-fields select { width: 100%; }
  .clock-actions :global(.button) { text-wrap: pretty; }
  @container (max-width: 26rem) {
    .milestones { flex-direction: column; }
    .milestones li { flex-direction: row; align-items: center; gap: .625rem; padding-block: .375rem; }
    .milestones li::before { inset-inline-start: .3125rem; inset-block-start: 50%; width: 2px; height: 100%; }
    .milestones .dot { margin: 0; flex: 0 0 auto; }
    .milestones .when { min-width: 5ch; }
  }
</style>
