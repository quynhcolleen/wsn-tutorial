<script lang="ts">
  import { tick } from 'svelte';
  import { batterySteps } from '../lesson-model.js';
  import Lab from '../ui/Lab.svelte';
  import Button from '../ui/Button.svelte';
  import Icon from '../ui/Icon.svelte';
  import NetworkScene from '../ui/NetworkScene.svelte';
  import Quiz from '../ui/Quiz.svelte';

  let { active }: { active: boolean } = $props();
  let step = $state(0);
  let playing = $state(false);
  let inFlight = $state(false);
  let scene: ReturnType<typeof NetworkScene>;
  let prompt: HTMLHeadingElement;
  let quiz = $state<ReturnType<typeof Quiz>>();
  let frame = $derived(batterySteps[step]);
  const point: Record<string, [number, number]> = { A: [18, 24], B: [18, 71], R: [51, 49], H: [83, 49] };
  const links: [[number, number], [number, number]][] = [[point.A, point.R], [point.B, point.R], [point.R, point.H]];
  const devices = [['A', 'Nhiệt kế A'], ['B', 'Nhiệt kế B'], ['R', 'Máy giữa']];
  const captions = [
    ['Hai nhiệt kế dùng chung một máy giữa', 'Nhiệt kế A đã đo được 28 °C, nhiệt kế B đo được 26 °C. Cả hai dùng chung một máy chuyển tiếp để gửi số đo về nhà.'],
    ['Máy giữa vừa nhận 28 °C', 'A dùng một vạch để phát. Máy giữa cũng dùng một vạch để thu. Trong nhà vẫn chưa có số đo.'],
    ['Số đo của A đã về nhà', 'Máy giữa dùng thêm một vạch để chuyển tiếp 28 °C. Nó còn hai vạch để phục vụ nhiệt kế B.'],
    ['Máy giữa vừa nhận 26 °C', 'Lần này B dùng một vạch để phát. Máy giữa dùng một vạch để thu và chỉ còn một vạch cho chặng cuối.'],
    ['Số đo của B đã về nhà', 'Màn hình trong nhà hiện 26 °C. Máy giữa vừa dùng vạch pin cuối để chuyển tiếp. A và B vẫn còn ba vạch mỗi máy.']
  ];
  const notices = ['', 'A đang gửi 28 °C cho máy giữa…', 'Máy giữa đang gửi 28 °C về nhà…', 'B đang gửi 26 °C cho máy giữa…', 'Máy giữa đang gửi 26 °C về nhà…'];

  async function focusStep(expected: number) {
    await tick();
    if (!active || step !== expected) return;
    if (step === 0) quiz?.focus();
    else prompt?.focus();
  }

  async function sendNext() {
    if (playing || inFlight) return;
    const next = step + 1;
    const hop = batterySteps[next]?.transfer;
    if (!hop) return;
    inFlight = true;
    await scene.send([[point[hop.from], point[hop.to]]], undefined, () => {
      step = next;
      inFlight = false;
    });
    await focusStep(next);
  }

  function goBack(to: number) {
    scene.stop();
    scene.clearRecording();
    step = to;
    inFlight = false;
    return focusStep(to);
  }
</script>

<Lab title="Theo dõi pin qua từng chặng">
  {#snippet evidence()}
    <div class="lab-scene-wrap">
      <div class="scene-topline"><span><i></i>{step === 0 ? 'Mỗi viên pin có 4 vạch' : 'Mỗi lượt gửi hoặc nhận tốn một vạch'}</span></div>
      <NetworkScene
        bind:this={scene} bind:playing {active} {links}
        label={`Hai nhiệt kế gửi qua máy giữa để về nhà. Đã xong ${step} trong 4 chặng.`}
        traveled={frame.transfer ? [[point[frame.transfer.from], point[frame.transfer.to]]] : []}
        nodes={[
          { id: 'A', label: 'Nhiệt kế A', icon: 'sensor', point: point.A, state: 'node-sensor', reading: '28 °C', cells: frame.charge.A },
          { id: 'B', label: 'Nhiệt kế B', icon: 'sensor', point: point.B, state: 'node-sensor', reading: '26 °C', cells: frame.charge.B },
          { id: 'R', label: 'Máy giữa', icon: 'relay', point: point.R, state: frame.charge.R === 0 ? 'node-empty' : 'node-relay', reading: step === 0 ? '' : step < 3 ? '28 °C' : '26 °C', cells: frame.charge.R },
          { id: 'H', label: 'Trong nhà', icon: 'home', point: point.H, state: 'node-home', reading: frame.house === null ? '' : frame.house + ' °C' }
        ]}
      />
    </div>
    <dl class="readouts battery-readouts">
      {#each devices as [key, label]}
        <div class:depleted={frame.charge[key] === 0}>
          <dt>{label}</dt>
          <dd>
            <span class="battery-cells" aria-hidden="true">{#each [1, 2, 3, 4] as cell}<i class:filled={cell <= frame.charge[key]}></i>{/each}</span>
            {frame.charge[key]}/4
          </dd>
        </div>
      {/each}
      <div><dt>Trong nhà</dt><dd>{frame.house === null ? '—' : frame.house + ' °C'}<small>Dùng điện lưới</small></dd></div>
    </dl>
  {/snippet}
  <div class="lab-body">
    <small class="progress-label">Đã xong {step} / {batterySteps.length - 1} chặng</small>
    <h3 tabindex="-1" bind:this={prompt}>{captions[step][0]}</h3>
    <p>{captions[step][1]}</p>
    {#if step === 0}
      <Quiz bind:this={quiz} question="Khi A gửi 28 °C đến máy giữa, thiết bị nào sẽ mất pin?"
        answers={[
          { label: 'Chỉ nhiệt kế A', correct: false, detail: 'Hãy nghĩ đến máy giữa. Bộ thu của nó cũng phải hoạt động để đọc gói tin từ A.' },
          { label: 'Cả A và máy giữa', correct: true, detail: 'A bật bộ phát, còn máy giữa bật bộ thu. Hãy theo dõi vạch pin của hai máy khi gói đến nơi.' }
        ]} oncontinue={sendNext} continueLabel="Gửi 28 °C tới máy giữa" />
    {:else if step < 4}
      <div class="actions">
        <Button onclick={(event) => { if (event.detail < 2) void sendNext(); }} disabled={playing || inFlight}><Icon name="play" />{batterySteps[step + 1].transfer?.action}</Button>
      </div>
    {:else}
      <Quiz question="Sau hai số đo, vì sao máy giữa hết pin trước?" answers={[
        { label: 'Máy phải nhận rồi gửi hộ cả hai lần', correct: true, detail: 'Hai nhiệt kế mỗi máy chỉ phát một lần. Máy giữa thực hiện hai lượt nhận và hai lượt phát, dùng hết bốn vạch.' },
        { label: 'Số đo thứ hai dài hơn', correct: false, detail: 'Hai số đo trong bài này có độ dài bằng nhau. Hãy đếm số lượt thu và phát của máy giữa.' }
      ]} continueLabel="Sang bài định tuyến" oncontinue={() => { location.hash = 'chon-duong'; }} />
    {/if}
    <div class="battery-status" aria-live={active ? 'polite' : 'off'} aria-atomic="true">
      {#if inFlight}<p>{notices[step + 1]}</p>{/if}
    </div>
    {#if step > 0}
      <div class="actions">
        <Button variant="outline" onclick={() => goBack(step - 1)}><Icon name="arrow-left" size={16} />Chặng trước</Button>
        <Button variant="ghost" onclick={() => goBack(0)}><Icon name="reset" size={16} />Xem lại từ đầu</Button>
      </div>
    {/if}
  </div>
</Lab>

<style>
  .battery-status:empty { display: none; }
  .battery-cells { display: inline-flex; vertical-align: .05em; gap: 2px; padding: 2px; border: 1px solid #73847b; border-radius: 3px; }
  .battery-cells i { width: 4px; height: 8px; border-radius: 1px; background: #dbe3dd; }
  .battery-cells .filled { background: var(--teal); }
  .depleted .battery-cells { border-color: var(--rust); }
</style>
