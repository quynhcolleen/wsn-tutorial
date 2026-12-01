<script lang="ts">
  import { tick } from 'svelte';
  import { edges, topologyNodes, validEdges } from '../lesson-model.js';
  import Lab from '../ui/Lab.svelte';
  import Button from '../ui/Button.svelte';
  import Disclosure from '../ui/Disclosure.svelte';
  import Icon from '../ui/Icon.svelte';
  import NetworkScene from '../ui/NetworkScene.svelte';
  import Quiz from '../ui/Quiz.svelte';
  import Supplement from '../Supplement.svelte';

  let { active, printing = false }: { active: boolean; printing?: boolean } = $props();
  const delays = [16, 32, 32, 48, null];
  const names: Record<string, string> = { A: 'A', B: 'B', C: 'C', H: 'Nhà' };
  const point = (node: string): [number, number] => [11 + topologyNodes[node as keyof typeof topologyNodes] * 1.42, 51];
  const name = (edge: typeof edges[number]) => `${names[edge.from]}–${names[edge.to]}`;
  let selected = $state<string[]>([]);
  let selectedEdges = $derived(edges.filter(edge => selected.includes(edge.id)));
  let endpoint = $state<string>();
  let notice = $state('');
  let submitted = $state(false);
  let invalid = $state<string>();
  let feedback = $state('');
  let showMap = $state(false);
  let showFinal = $state(false);
  let showReference = $state(false);
  let pairs = $state<HTMLFieldSetElement>();
  let mapStart = $state<HTMLElement>();
  let reviewed = $state<HTMLElement>();
  let finalQuiz = $state<ReturnType<typeof Quiz>>();
  let endNote = $state<HTMLElement>();

  function pickNode(id: string) {
    if (submitted) return;
    if (id === endpoint) {
      endpoint = undefined;
      notice = 'Đã bỏ chọn điểm đầu.';
      return;
    }
    if (endpoint === undefined) {
      endpoint = id;
      notice = '';
      return;
    }
    const edge = edges.find(edge =>
      (edge.from === endpoint && edge.to === id) || (edge.from === id && edge.to === endpoint));
    if (edge) {
      const removing = selected.includes(edge.id);
      selected = removing ? selected.filter(id => id !== edge.id) : [...selected, edge.id];
      notice = `${removing ? 'Đã bỏ' : 'Đã nối'} cặp ${name(edge)}.`;
    }
    endpoint = undefined;
  }

  function changedPair() {
    endpoint = undefined;
    notice = '';
  }

  async function check() {
    if (submitted || !selected.length || endpoint !== undefined) return;
    const extra = selectedEdges.find(edge => !validEdges.includes(edge.id));
    const missing = edges.find(edge => validEdges.includes(edge.id) && !selected.includes(edge.id));
    invalid = (extra ?? missing)?.id;
    feedback = extra
      ? `${name(extra)} dài ${extra.distance} m, vượt tầm 20 m. Hãy sửa các cạnh quá dài.`
      : missing
        ? `${name(missing)} dài ${missing.distance} m, nằm trong tầm phát. Hãy kiểm tra các cặp còn thiếu.`
        : 'A gửi tới B ở 15 m, B gửi tới C ở 20 m và C gửi về nhà ở 20 m. Cặp cách nhau đúng bằng tầm phát vẫn nối được.';
    submitted = true;
    await tick();
    reviewed?.focus();
  }

  async function retry() {
    submitted = false;
    invalid = undefined;
    feedback = '';
    changedPair();
    await tick();
    pairs?.querySelector('input')?.focus();
  }

  async function openMap() {
    showMap = true;
    await tick();
    mapStart?.focus();
  }

  async function openFinal() {
    showFinal = true;
    await tick();
    finalQuiz?.focus();
  }

  async function finish() {
    showReference = true;
    await tick();
    endNote?.focus();
  }
</script>

<Lab title="Nhật ký truyền gói" label="Số liệu minh họa">
  {#snippet evidence()}
    <div class="lab-scene-wrap packet-board">
      <div class="packet-ledger" aria-label="Nhật ký của năm gói">
        <div class="packet-heading" aria-hidden="true"><span>Gói tin</span><span>Độ trễ đến nhà</span><span>Kết quả</span></div>
        <ol>
          {#each delays as delay, index}
            <li class:lost={delay === null}>
              <span class="packet-id">
                <svg viewBox="0 0 26 21" aria-hidden="true"><rect x="2" y="3" width="21" height="15" rx="2"/><path d="m3 4 9.5 7.5L22 4m-19 13 6-5m13 5-6-5"/></svg>
                <span>Gói {index + 1}</span>
              </span>
              {#if delay !== null}
                <span class="delay-track"><i style:width={delay / 48 * 100 + '%'}></i><strong>{delay} ms</strong></span>
                <span class="outcome"><Icon name="check" size={15}/>Đã đến</span>
              {:else}
                <span class="delay-absent">—</span>
                <span class="outcome"><Icon name="x" size={15}/>Bị hủy</span>
              {/if}
            </li>
          {/each}
        </ol>
      </div>
      <dl class="packet-totals">
        <div><dt>Nút đầu hết pin</dt><dd>50 <small>s</small></dd></div>
        <div><dt>Tổng năng lượng</dt><dd>2.000 <small>µJ</small></dd></div>
      </dl>
    </div>
  {/snippet}
  <div class="lab-body">
    <h3>Đếm các gói đã đến đích</h3>
    <p>Cả năm gói đều được tạo trước khi nút đầu tiên hết pin. PDR bằng <strong>số gói đến nhà</strong> chia cho <strong>tổng số gói được tạo</strong>.</p>
    <Quiz question="Tỷ lệ gói đến nhà (PDR) là bao nhiêu?" answers={[
      { label: '20%', correct: false, detail: 'Một phần năm là tỷ lệ mất gói. Hãy đếm các dòng có dấu tích để tìm tử số của PDR.' },
      { label: '100%', correct: false, detail: 'Mẫu số gồm cả gói đã bị hủy. Có năm gói được tạo và bốn gói đến nhà.' },
      { label: '80%', correct: true, detail: 'Bốn trong năm gói đến đích. 4 ÷ 5 = 0,8, tức 80%.' }
    ]} continueLabel="Sang bài vẽ bản đồ" oncontinue={openMap} />
    {#if showMap || printing}
      <Disclosure title="Đối chiếu ba chỉ số còn lại">
        <ul>
          <li>Độ trễ trung bình là (16 + 32 + 32 + 48) ÷ 4 = <strong>32 ms</strong>. Chỉ những gói đã tới nhà mới có độ trễ đến đích.</li>
          <li>Tổng chi phí 2.000 µJ gồm cả lần gửi thất bại và bản tin điều khiển. Chia cho 4 gói đã giao được <strong>500 µJ/gói</strong>.</li>
          <li>Nút đầu tiên hết pin ở <strong>giây thứ 50</strong> (FND), tương ứng 10 vòng nếu mỗi vòng dài 5 giây. HND là thời điểm một nửa số nút chết.</li>
        </ul>
      </Disclosure>
    {/if}
  </div>
</Lab>

{#if showMap || printing}
  <Supplement chapter="thi-nghiem" />

  <Lab title="Nối các máy trong bán kính 20 m" label="Dựng đồ thị">
    {#snippet evidence()}
      <div class="lab-scene-wrap map-board">
        <div class="map-key"><i></i>Liên kết bạn chọn</div>
        <NetworkScene
          {active} arcLinks onNode={pickNode}
          label={`A ở 0 m, B ở 15 m, C ở 35 m và nhà ở 55 m. ${selectedEdges.length ? 'Đã nối ' + selectedEdges.map(name).join(', ') : 'Chưa nối cặp nào'}.`}
          nodes={Object.entries(topologyNodes).map(([id, meters]) => ({
            id, point: point(id), label: names[id], icon: id === 'H' ? 'home' : undefined, state: id === 'H' ? 'node-home' : 'node-sensor',
            value: meters + ' m', selected: id === endpoint, ...(!submitted ? { pickLabel: 'Chọn điểm ' + names[id] } : {})
          }))}
          traveled={selectedEdges.map(edge => [point(edge.from), point(edge.to)])}
        />
        <p class="map-state" aria-live={active ? 'polite' : 'off'} aria-atomic="true">
          {#if endpoint !== undefined}Đã chọn {names[endpoint]}. Chọn điểm còn lại hoặc nhấn lại để hủy.
          {:else if notice}{notice}
          {:else if !selected.length}Chưa nối cặp nào.
          {:else}Đã chọn {selected.length} cặp.{/if}
        </p>
      </div>
    {/snippet}
    <div class="lab-body">
      <h3 tabindex="-1" bind:this={mapStart}>Cặp nào gửi trực tiếp được?</h3>
      <p>Chọn lần lượt hai điểm trên hình để nối chúng. Chọn lại cùng cặp để bỏ cạnh, hoặc đánh dấu các cặp trong danh sách.</p>
      <fieldset bind:this={pairs} disabled={submitted}>
        <legend>Các cặp máy</legend>
        <div class="edge-choices">
          {#each edges as edge (edge.id)}
            <label class:edge-error={invalid === edge.id} class:pair-selected={selected.includes(edge.id)}>
              <input type="checkbox" value={edge.id} bind:group={selected} onchange={changedPair}/>
              {name(edge)} <span>{edge.distance} m</span>
            </label>
          {/each}
        </div>
      </fieldset>
      {#if submitted}
        <p tabindex="-1" bind:this={reviewed} class={`feedback feedback--${invalid ? 'warning' : 'success'}`}>
          <Icon name={invalid ? 'alert' : 'check'}/><span><strong>{invalid ? 'Chưa đúng.' : 'Đúng rồi.'}</strong> {feedback}</span>
        </p>
        <div class="actions">
          {#if invalid}<Button variant="outline" onclick={retry}>Sửa bản đồ</Button>
          {:else}<Button onclick={openFinal}>Sang câu hỏi cuối<Icon name="arrow-right" size={16}/></Button>{/if}
        </div>
      {:else}
        <div class="actions">
          <Button onclick={check} disabled={!selected.length || endpoint !== undefined}>Kiểm tra bản đồ</Button>
          {#if selected.length || endpoint !== undefined}<Button variant="ghost" onclick={() => { selected = []; changedPair(); }}>Xóa lựa chọn</Button>{/if}
        </div>
      {/if}
    </div>
  </Lab>
{/if}

{#if showFinal || printing}
  <div class="standalone-quiz">
    <Quiz bind:this={finalQuiz} question="Nếu máy B cạn pin trong bản đồ vừa vẽ, bạn sẽ kiểm tra điều gì?" answers={[
      { label: 'Mọi máy đã hết pin chưa', correct: false, detail: 'Một máy trung chuyển hết pin đã có thể làm đứt đường. Hãy nhìn các cạnh còn lại khi bỏ B.' },
      { label: 'A còn đường nào đến nhà hay không', correct: true, detail: 'Khi bỏ B và các cạnh qua B, A cách C tới 35 m. A bị cô lập dù C vẫn liên lạc được với nhà.' }
    ]} continueLabel="Xem cách viết bài kiểm thử" oncontinue={finish} />
  </div>
{/if}

{#if showReference || printing}
  <h2 tabindex="-1" bind:this={endNote}>Kiểm thử bản đồ vừa dựng</h2>
  <Supplement chapter="thi-nghiem" afterMap />
{/if}

<style>
  .packet-board, .map-board { display: grid; align-content: center; gap: .9rem; }
  .packet-ledger { border-block: 1px solid var(--color-border); color: var(--color-foreground); }
  .packet-heading, .packet-ledger li { display: grid; grid-template-columns: minmax(3.6rem,.8fr) minmax(3.75rem,1.45fr) minmax(3.7rem,.65fr); align-items: center; column-gap: .7rem; }
  .packet-heading { padding: .5rem .2rem; color: var(--color-muted-foreground); font-size: .8125rem; font-weight: 600; border-bottom: 1px solid var(--color-border); }
  .packet-ledger ol { margin: 0; padding: 0; list-style: none; }
  .packet-ledger li { min-height: 2.75rem; padding: .3rem .2rem; font-size: .875rem; }
  .packet-ledger li + li { border-top: 1px dashed var(--color-border); }
  .packet-id, .outcome { display: flex; gap: .32rem; align-items: center; }
  .packet-id { font-weight: 650; }
  .packet-id svg { width: 1.45rem; flex-shrink: 0; stroke: #38598a; fill: #e3ebf5; stroke-width: 1.4; stroke-linejoin: round; }
  .delay-track { position: relative; display: flex; align-items: center; min-height: 1.5rem; }
  .delay-track i { position: absolute; left: 0; height: 1.4rem; background: #d3e7de; border-left: 2px solid #458173; border-radius: 0 2px 2px 0; }
  .delay-track strong { position: relative; padding-inline-start: .35rem; font: 600 .74rem/1 var(--font-mono); color: #214f47; white-space: nowrap; }
  .outcome { font-weight: 600; color: #266a55; white-space: nowrap; }
  .lost .outcome { color: #973f31; }
  .lost .packet-id svg { stroke: #9c5b44; fill: #f3e5d9; }
  .delay-absent { padding-inline-start: .35rem; }
  .packet-totals { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); }
  .packet-totals > div + div { border-left: 1px solid var(--color-border); padding-left: 1rem; }
  .packet-totals dt { font-size: .8rem; color: var(--color-muted-foreground); }
  .packet-totals dd { font-size: 1.4rem; font-weight: 650; color: var(--color-foreground); }
  .packet-totals small { font-size: .84rem; }
  .map-key { display: flex; gap: .45rem; align-items: center; color: #3c5552; font-size: .8rem; font-weight: 600; }
  .map-key i { width: 1.3rem; border-block-start: 2px solid var(--teal); }
  .map-state { min-height: 2.7em; color: #38594f; font-size: .875rem; line-height: 1.4; }
  .edge-choices { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .edge-choices .pair-selected { border-color: #7188aa; background: #eff3f9; }
  .edge-choices .edge-error { border-color: #a04a38; background: #fbece6; }
  fieldset:disabled label { cursor: default; }
  @media (max-width: 24rem) {
    .packet-heading, .packet-ledger li { column-gap: .4rem; }
    .packet-id svg { width: 1.2rem; }
  }
</style>
