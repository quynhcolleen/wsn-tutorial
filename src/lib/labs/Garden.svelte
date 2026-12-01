<script lang="ts">
  import { tick } from 'svelte';
  import { format, gardenHop, gardenRange } from '../lesson-model.js';
  import Lab from '../ui/Lab.svelte';
  import Button from '../ui/Button.svelte';
  import Icon from '../ui/Icon.svelte';
  import NetworkScene from '../ui/NetworkScene.svelte';
  import Quiz from '../ui/Quiz.svelte';

  type Point = [number, number];
  type Link = [Point, Point];
  const Stage = { Measure: 0, Predict: 1, Move: 2, TryDirect: 3, PlaceRelay: 4, SendToRelay: 5, Forward: 6, Done: 7 } as const;

  let { active, printing = false }: { active: boolean; printing?: boolean } = $props();
  let step = $state<number>(Stage.Measure);
  let distance = $state(20);
  let hint = $state('');
  let playing = $state(false);
  let inFlight = $state('');
  let scene: ReturnType<typeof NetworkScene>;
  let quiz = $state<ReturnType<typeof Quiz>>();
  let prompt = $state<HTMLHeadingElement>();
  let primary = $state<HTMLButtonElement>();
  const home: Point = [81, 48];
  let sensor = $derived<Point>([home[0] - 1.54 * distance, home[1]]);
  let relay = $derived<Point>([(sensor[0] + home[0]) / 2, home[1]]);
  let hasRelay = $derived(step >= Stage.SendToRelay);
  let sensorReading = $derived(step === Stage.Measure ? '' : step < Stage.TryDirect ? '28 °C' : '26 °C');
  let homeReading = $derived(step < Stage.Move ? '' : step === Stage.Done ? '26 °C' : '28 °C');
  let distances = $derived(hasRelay
    ? [[sensor, relay], [relay, home]].map(([a,b]) => ({ from: a[0], to: b[0], label: format(distance / 2, 1) + ' m' }))
    : [{ from: sensor[0], to: home[0], label: distance + ' m' }]);
  let links = $derived<Link[]>(hasRelay ? [[sensor, relay], [relay, home]] : [[sensor, home]]);
  let traveled = $derived<Link[]>(step === Stage.Done ? links : step === Stage.Forward ? [[sensor, relay]] : step === Stage.Move && distance === 20 ? [[sensor, home]] : []);

  const titles = [
    'Đo nhiệt độ ngoài vườn', '', 'Đưa nhiệt kế ra xa nhà', 'Thử gửi số đo mới',
    'Tìm chỗ đặt máy chuyển tiếp', 'Gửi số đo đến máy giữa', 'Chuyển tiếp số đo về nhà', 'Số đo đã đi qua hai chặng'
  ];
  const actions = ['Đo nhiệt độ', '', 'Đo ở vị trí mới', 'Gửi thử 26 °C', 'Đặt máy ở giữa', 'Gửi tới máy giữa', 'Gửi về nhà', ''];
  let descriptions = $derived([
    'Chạm vào nhiệt kế để đo. Hãy quan sát màn hình nào hiện số đầu tiên.',
    '',
    'Nhà vừa nhận được 28 °C. Kéo nhiệt kế hoặc dùng thanh khoảng cách để đặt nó cách nhà hơn 25 m, rồi đo lần nữa.',
    'Nhiệt kế ở vị trí mới đo được 26 °C. Trong nhà vẫn hiện 28 °C. Hãy thử gửi số đo mới về thẳng nhà.',
    `Sóng chỉ tới được ${gardenRange} m trong khi nhà cách ${distance} m. Chạm vào vị trí giữa vườn để đặt một máy chuyển tiếp.`,
    `Mỗi chặng dài ${format(distance / 2, 1)} m, vừa tầm phát 25 m. Gửi 26 °C cho máy giữa và quan sát màn hình trong nhà.`,
    'Máy giữa đã nhận được 26 °C. Trong nhà vẫn hiện 28 °C. Bây giờ máy giữa có thể gửi tiếp.',
    'Màn hình trong nhà đã đổi từ 28 °C sang 26 °C. Nhà nhận được số đo mới sau khi máy giữa gửi chặng thứ hai.'
  ]);

  async function focusStep(expected: number) {
    await tick();
    if (!active || step !== expected) return;
    if (expected === Stage.Predict) quiz?.focus();
    else if (expected === Stage.Measure) primary?.focus();
    else prompt?.focus();
  }

  function move(percent: number) {
    setDistance(Math.round((home[0] - percent) / 1.54));
  }

  function setDistance(meters: number) {
    if (step !== Stage.Move || playing || inFlight) return;
    const next = Math.min(44, Math.max(20, meters));
    if (next === distance) return;
    scene.clearRecording();
    distance = next;
    hint = '';
  }

  function jump(next: number) {
    scene.stop();
    scene.clearRecording();
    if (next < Stage.Move) distance = 20;
    hint = '';
    inFlight = '';
    step = next;
    return focusStep(next);
  }

  async function send(toStep: number, path: Link, notice: string, blocked = false) {
    if (playing || inFlight) return;
    inFlight = notice;
    await scene.send([path], undefined, () => {
      step = toStep;
      inFlight = '';
    }, blocked);
    await focusStep(toStep);
  }

  function next() {
    if (playing || inFlight) return;
    switch (step) {
      case Stage.Measure:
        return jump(Stage.Predict);
      case Stage.Move:
        if (gardenHop(distance)) {
          hint = `Ở ${distance} m, nhà vẫn nằm trong tầm phát. Hãy tăng khoảng cách lên hơn 25 m để thử vị trí mới.`;
          return;
        }
        return jump(Stage.TryDirect);
      case Stage.TryDirect: {
        const limit: Point = [sensor[0] + (home[0] - sensor[0]) * gardenRange / distance, sensor[1]];
        return send(Stage.PlaceRelay, [sensor, limit], 'Nhiệt kế đang thử gửi 26 °C thẳng về nhà…', true);
      }
      case Stage.PlaceRelay:
        return jump(Stage.SendToRelay);
      case Stage.SendToRelay:
        return send(Stage.Forward, [sensor, relay], 'Nhiệt kế đang gửi 26 °C cho máy giữa…');
      case Stage.Forward:
        return send(Stage.Done, [relay, home], 'Máy giữa đang chuyển tiếp 26 °C về nhà…');
    }
  }

  function sendFirst() {
    if (step === Stage.Predict) return send(Stage.Move, [sensor, home], 'Nhiệt kế đang gửi 28 °C về nhà…');
  }

  function pick(id: string) {
    if ((id === 'sensor' && step === Stage.Measure) || (id === 'relay' && step === Stage.PlaceRelay)) void next();
  }
</script>

<Lab title="Đo và gửi số đo">
  {#snippet evidence()}
    <div class="lab-scene-wrap">
      <div class="scene-topline"><span><i></i>Tầm phát <strong>{gardenRange} m</strong></span><span class="numeric">Cách nhà {distance} m</span></div>
      <NetworkScene
        bind:this={scene} bind:playing {active} {links} {traveled} {distances} sceneKind="garden"
        label={`Nhiệt kế cách nhà ${distance} m. Nhiệt kế ${sensorReading || 'chưa đo'}. Màn hình trong nhà ${homeReading || 'chưa nhận số đo'}.`}
        lowRange={!hasRelay && !gardenHop(distance)}
        editableNode={step === Stage.Move && !playing ? 'sensor' : undefined} onDrag={move} onNode={pick}
        nodes={[
          { id: 'sensor', label: 'Nhiệt kế', icon: 'sensor', point: sensor, state: 'node-sensor', reading: sensorReading, pickLabel: step === Stage.Measure ? 'Đo nhiệt độ ngoài vườn' : undefined },
          ...(step >= Stage.PlaceRelay ? [{
            id: 'relay', label: hasRelay ? 'Máy giữa' : 'Đặt máy ở đây', icon: 'relay', point: relay,
            state: hasRelay ? 'node-relay' : 'node-relay node-placement', reading: step >= Stage.Forward ? '26 °C' : '',
            pickLabel: step === Stage.PlaceRelay ? 'Đặt máy chuyển tiếp ở giữa vườn' : undefined
          }] : []),
          { id: 'house', label: 'Trong nhà', icon: 'home', point: home, state: 'node-home', reading: homeReading }
        ]}
      />
    </div>
    <dl class="readouts garden-readouts">
      <div><dt><i class="sensor-dot"></i>Nhiệt kế</dt><dd>{sensorReading || '—'}<small>{step === Stage.Measure ? 'Chưa đo' : step < Stage.TryDirect ? 'Lần đo thứ nhất' : 'Lần đo thứ hai'}</small></dd></div>
      <div><dt><i class="home-dot"></i>Trong nhà</dt><dd>{homeReading || '—'}<small>{step < Stage.Move ? 'Chưa nhận số đo' : step === Stage.Done ? 'Đã nhận lần hai' : 'Số đo lần đầu'}</small></dd></div>
    </dl>
  {/snippet}
  <div class="lab-body">
    <small class="progress-label">Bước {step + 1} / {titles.length}</small>
    {#if step === Stage.Predict}
      <Quiz bind:this={quiz} question="Nhiệt kế vừa đo được 28 °C. Lúc này, thiết bị nào đã biết số đo?"
        answers={[
          { label: 'Chỉ nhiệt kế', correct: true, detail: 'Số 28 đang nằm ở nhiệt kế. Muốn màn hình trong nhà hiện số này, nhiệt kế cần gửi một gói tin.' },
          { label: 'Cả nhiệt kế và máy trong nhà', correct: false, detail: 'Nhìn hai màn hình trong vườn. Nhiệt kế đã đọc được 28 °C, còn màn hình trong nhà đang chờ gói tin đầu tiên.' }
        ]} oncontinue={sendFirst} continueLabel="Gửi 28 °C về nhà" />
    {:else}
      <h3 tabindex="-1" bind:this={prompt}>{titles[step]}</h3>
      <p class:message--warning={step === Stage.PlaceRelay}>{descriptions[step]}</p>
      {#if step === Stage.Move}
        <div class="distance-field">
          <label class="range-label" for="garden-distance">Khoảng cách từ nhiệt kế đến nhà <output for="garden-distance">{distance} m</output></label>
          <input id="garden-distance" type="range" min="20" max="44" step="1" value={distance} disabled={playing} oninput={(event) => setDistance(event.currentTarget.valueAsNumber)} />
        </div>
      {/if}
      {#if actions[step]}
        <div class="actions">
          <Button bind:ref={primary} onclick={(event) => { if (event.detail < 2) void next(); }} disabled={playing || !!inFlight}>
            <Icon name={step === Stage.Measure || step === Stage.Move ? 'sensor' : step === Stage.PlaceRelay ? 'relay' : 'play'} />{actions[step]}
          </Button>
        </div>
      {/if}
    {/if}
    <div class="garden-status" aria-live={active ? 'polite' : 'off'} aria-atomic="true">
      {#if inFlight || hint}<p class:message--warning={!!hint}>{inFlight || hint}</p>{/if}
    </div>
    {#if step > Stage.Measure}
      <div class="actions">
        {#if step === Stage.Done}
          <a href="#pin" class="button button--default" aria-label="Tiếp theo, sang bài Pin">Tiếp theo <Icon name="arrow-right" size={16} /></a>
        {/if}
        <Button variant="ghost" onclick={() => jump(step - 1)}><Icon name="arrow-left" size={16} />Bước trước</Button>
        <Button variant="ghost" onclick={() => jump(Stage.Measure)}><Icon name="reset" size={16} />Bắt đầu lại</Button>
      </div>
    {/if}
  </div>
</Lab>

{#if step === Stage.Done || printing}
  <div class="note">
    <p><strong>Một gói tin, hai chặng.</strong> Số 26 đi trong một <strong>gói tin</strong> (packet). Nhiệt kế gửi gói cho máy giữa là một <strong>chặng</strong> (hop). Máy giữa gửi tiếp về nhà là chặng thứ hai.</p>
    <p>Nhiệt kế là <strong>nút cảm biến</strong> (sensor node), máy giữa là <strong>nút chuyển tiếp</strong> (relay), còn máy trong nhà là <strong>nút thu</strong> (sink). Chúng cùng tạo thành một <strong>mạng cảm biến không dây</strong> (WSN).</p>
  </div>
{/if}

<style>
  .garden-status:empty { display: none; }
  .distance-field { display: grid; gap: .125rem; }
</style>
