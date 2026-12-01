<script lang="ts">
  import { crossover, format, receiveEnergy, transmitEnergy } from '../lesson-model.js';
  import Lab from '../ui/Lab.svelte';
  import Button from '../ui/Button.svelte';
  import Quiz from '../ui/Quiz.svelte';

  let { active }: { active: boolean } = $props();
  let bits = $state<number | undefined>(4000);
  let distance = $state(30);
  const limit = 120;
  const top = 30;
  const bottom = 188;
  const left = 56;
  const right = 13;
  let chartWidth = $state(440);
  let width = $derived(Math.max(220, chartWidth));
  let valid = $derived(bits !== undefined && Number.isInteger(bits) && bits >= 1 && bits <= 1_000_000);
  let tx = $derived(valid ? transmitEnergy(bits!, distance) : 0);
  let rx = $derived(valid ? receiveEnergy(bits!) : 0);
  let peak = $derived(transmitEnergy(valid ? bits! : 4000, limit));
  let tickSize = $derived.by(() => {
    const magnitude = 10 ** Math.floor(Math.log10(peak / 4));
    return magnitude * [1, 2, 5, 10].find(factor => factor * magnitude >= peak / 4)!;
  });
  let tickCount = $derived(Math.ceil(peak / tickSize));
  let ceiling = $derived(tickSize * tickCount);
  const x = (meters: number) => left + meters / limit * (width - left - right);
  const y = (energy: number) => bottom - energy / ceiling * (bottom - top);
  let trace = $derived(valid ? Array.from({ length: limit + 1 }, (_, meters) =>
    `${meters ? 'L' : 'M'}${x(meters).toFixed(1)} ${y(transmitEnergy(bits!, meters)).toFixed(2)}`).join(' ') : '');

  function moveMarker(event: PointerEvent & { currentTarget: SVGRectElement }) {
    const rect = event.currentTarget.getBoundingClientRect();
    distance = Math.max(0, Math.min(limit, Math.round((event.clientX - rect.left) / rect.width * limit * 10) / 10));
  }

  function moveByKey(event: KeyboardEvent) {
    const jumps: Record<string, number> = {
      ArrowRight: 0.1, ArrowUp: 0.1, ArrowLeft: -0.1, ArrowDown: -0.1,
      PageUp: 10, PageDown: -10, Home: -limit, End: limit
    };
    if (!(event.key in jumps)) return;
    event.preventDefault();
    distance = Math.max(0, Math.min(limit, Math.round((distance + jumps[event.key]) * 10) / 10));
  }

  function reset() {
    bits = 4000;
    distance = 30;
  }
</script>

<Lab title="Năng lượng phát và thu" label="Mô hình radio">
  {#snippet evidence()}
    <div class="lab-scene-wrap energy-board">
      <div class="energy-key"><span><i class="tx-key"></i>Phát (TX)</span><span><i class="rx-key"></i>Thu (RX)</span></div>
      <figure bind:clientWidth={chartWidth}>
        <svg viewBox={`0 0 ${width} 230`} class="energy-plot" role="group" aria-label="Năng lượng phát và thu theo khoảng cách">
          <text x="3" y="14" class="axis-title">Năng lượng (µJ)</text>
          <rect x={x(crossover)} y={top} width={x(limit) - x(crossover)} height={bottom - top} fill="#f3e7c8" opacity=".62" />
          {#each Array(tickCount + 1) as _, index}
            <line x1={left} x2={x(limit)} y1={y(index * tickSize)} y2={y(index * tickSize)} class="grid" />
            <text x={left - 7} y={y(index * tickSize) + 4} text-anchor="end">{format(index * tickSize, 3)}</text>
          {/each}
          {#each [0, 30, 60, 90, 120] as meters}
            <line x1={x(meters)} x2={x(meters)} y1={bottom} y2={bottom + 4} class="axis" />
            <text x={x(meters)} y={bottom + 17} text-anchor="middle">{meters}</text>
          {/each}
          <path d={`M${left} ${top}V${bottom}H${x(limit)}`} fill="none" class="axis" />
          <text x={x(limit)} y={225} text-anchor="end" class="axis-title">Khoảng cách (m)</text>
          <line x1={x(crossover)} x2={x(crossover)} y1={top} y2={bottom} class="threshold" />
          <text x={x(crossover)} y={top - 5} text-anchor="middle" class="threshold-text">d₀</text>
          {#if valid}
            <path d={`${trace} L${x(limit)} ${bottom} H${left} Z`} fill="#538f80" fill-opacity=".08" />
            <path d={trace} class="tx-line" fill="none" />
            <line x1={left} x2={x(limit)} y1={y(rx)} y2={y(rx)} class="rx-line" />
            <line x1={x(distance)} x2={x(distance)} y1={y(tx)} y2={bottom} class="cursor" />
            <rect x={x(distance) - 3.5} y={y(rx) - 3.5} width="7" height="7" class="rx-marker" />
            <circle cx={x(distance)} cy={y(tx)} r="4.5" class="tx-marker" />
            <rect x={left} y={top} width={x(limit) - left} height={bottom - top}
              fill="transparent" class="plot-control" role="slider" tabindex="0"
              aria-label="Di chuyển điểm đo theo khoảng cách" aria-valuemin={0} aria-valuemax={limit}
              aria-valuenow={distance} aria-valuetext={format(distance) + ' mét'}
              onkeydown={moveByKey}
              onpointerdown={event => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                moveMarker(event);
              }}
              onpointermove={event => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) moveMarker(event);
              }}
            />
          {/if}
        </svg>
        <figcaption><i></i><span>Tại <strong>d₀ ≈ {format(crossover, 2)} m</strong>, số mũ của khoảng cách chuyển từ d² sang d⁴.</span></figcaption>
      </figure>
      <dl class="energy-values">
        <div><dt>Máy phát</dt><dd>{valid ? format(tx, 3) : '—'} <small>µJ</small></dd></div>
        <div><dt>Máy thu</dt><dd>{valid ? format(rx, 3) : '—'} <small>µJ</small></dd></div>
      </dl>
    </div>
  {/snippet}
  <div class="lab-body">
    <h3>Thay đổi khoảng cách</h3>
    <p>Giữ gói ở <strong>4.000 bit</strong> rồi kéo điểm trên đồ thị đến <strong>100 m</strong>. Theo dõi chi phí ở cả hai đầu liên kết.</p>
    <div class="field">
      <label for="bits">Độ dài gói (bit)</label>
      <input id="bits" type="number" min="1" max="1000000" step="1" inputmode="numeric" bind:value={bits} aria-invalid={!valid} aria-describedby={!valid ? 'radio-explain' : undefined} />
    </div>
    <div class="field">
      <label for="radio-distance" class="range-label">Khoảng cách <output for="radio-distance">{format(distance)} m</output></label>
      <input id="radio-distance" type="range" min="0" max={limit} step=".1" bind:value={distance} />
    </div>
    <div class="actions">
      <Button onclick={() => distance = 100}>Thử 100 m</Button>
      <Button onclick={reset} variant="ghost">Làm lại</Button>
    </div>
    <div aria-live={active ? 'polite' : 'off'} aria-atomic="true">
      <p id="radio-explain" class:message--warning={!valid}>
        {#if valid}
          <code>e_tx({bits}, {distance})</code> gồm {format(rx, 3)} µJ cho mạch điện tử và {format(tx - rx, 3)} µJ để khuếch đại tín hiệu theo {distance < crossover ? 'd²' : 'd⁴'}.
        {:else}
          Nhập số bit nguyên từ 1 đến 1.000.000 để xem đồ thị.
        {/if}
      </p>
    </div>
  </div>
</Lab>

<div class="standalone-quiz">
  <Quiz question="Giữ nguyên số bit và tăng khoảng cách, phần nào tăng?" answers={[
    { label: 'Năng lượng thu', correct: false, detail: 'Đường RX nằm ngang. Với 4.000 bit, máy thu dùng 200 µJ ở cả 30 m và 100 m.' },
    { label: 'Năng lượng phát', correct: true, detail: 'Ở 30 m, máy phát dùng 236 µJ. Ra tới 100 m, nó dùng 720 µJ để gửi cùng một gói vì phải khuếch đại sóng mạnh hơn.' }
  ]} continueLabel="Theo số 4.000 vào mã nguồn" oncontinue={() => location.hash = 'ma-nguon'} />
</div>

<style>
  .energy-board { display: grid; align-content: center; gap: .9rem; }
  .energy-key { display: flex; flex-wrap: wrap; gap: .5rem 1.2rem; color: var(--color-foreground); font-size: .84rem; font-weight: 650; }
  .energy-key span, figcaption { display: flex; align-items: center; gap: .45rem; }
  .energy-key i { width: 1.4rem; border-top: 3px solid; }
  .energy-key .tx-key { color: #244c88; }
  .energy-key .rx-key { color: #267567; border-top: 2px dashed; }
  figure { min-width: 0; width: 100%; margin: 0; }
  .energy-plot { width: 100%; display: block; }
  .energy-plot text { fill: var(--color-muted-foreground); font: 12px var(--font-sans); }
  .energy-plot .axis-title { font: 600 12px var(--font-sans); }
  .axis { stroke: var(--color-muted-foreground); }
  .grid { stroke: var(--color-border); stroke-dasharray: 2 4; }
  .threshold { stroke: #936318; stroke-width: 1.5; stroke-dasharray: 5 4; }
  .energy-plot .threshold-text { fill: #815815; font-weight: 700; }
  .tx-line { stroke: #244c88; stroke-width: 3; stroke-linejoin: round; }
  .rx-line { stroke: #267567; stroke-width: 2; stroke-dasharray: 7 4; }
  .cursor { stroke: #535e55; stroke-width: 1.25; stroke-dasharray: 2 3; }
  .rx-marker { fill: #267567; stroke: white; stroke-width: 1.5; }
  .tx-marker { fill: #244c88; stroke: white; stroke-width: 2; }
  .plot-control { cursor: crosshair; touch-action: pan-y; }
  figcaption { align-items: baseline; color: #655228; font-size: .81rem; line-height: 1.5; }
  figcaption i { width: .9rem; flex-shrink: 0; border-top: 2px dashed #936318; }
  .energy-values { display: grid; grid-template-columns: 1fr 1fr; border-top: 1px solid var(--color-border); padding-top: .75rem; }
  .energy-values > div + div { padding-left: 1rem; border-left: 1px solid var(--color-border); }
  .energy-values dt { color: var(--color-muted-foreground); font-size: .8rem; }
  .energy-values dd { color: #244c88; font: 650 clamp(1.15rem, 2vw, 1.65rem)/1.3 var(--font-sans); font-variant-numeric: tabular-nums; }
  .energy-values > div + div dd { color: #267567; }
  .energy-values small { font-size: .75em; font-weight: 500; }
</style>
