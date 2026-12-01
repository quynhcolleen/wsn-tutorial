<script lang="ts">
  import Lab from '../ui/Lab.svelte';
  import Button from '../ui/Button.svelte';
  import Icon from '../ui/Icon.svelte';

  let { active }: { active: boolean } = $props();
  let selected = $state(0);
  const steps = [
    {
      file: 'configs/base.yaml', symbol: 'k', name: 'Cấu hình', value: '4.000 bit',
      title: 'Khai báo độ dài gói', line: 8,
      code: 'packet_bits: 4000',
      explain: 'Tệp YAML ghép tên với giá trị. Ở đây, khóa packet_bits giữ số nguyên 4000, độ dài mỗi gói dữ liệu tính bằng bit.',
      next: 'Xem cách đọc cấu hình'
    },
    {
      file: 'src/config.py', symbol: '{}', name: 'Đọc tệp', value: 'int > 0',
      title: 'Kiểm tra dữ liệu đầu vào', line: 37,
      code: 'if type(config["packet_bits"]) is not int or config["packet_bits"] <= 0:\n    raise ValueError(f"{path}: packet_bits must be a positive integer")',
      explain: 'load_config đọc YAML thành từ điển Python. 4000 là số nguyên dương nên vượt qua kiểm tra này. Nếu nhập 0, hàm báo ValueError kèm tên tệp và khóa cần sửa.',
      next: 'Xem phép tính radio'
    },
    {
      file: 'src/radio.py', symbol: 'ƒ', name: 'Tính năng lượng', value: '236 µJ',
      title: 'Đưa 4.000 bit vào hàm phát', line: 33,
      code: 'if d < d0(eps_fs=eps_fs, eps_mp=eps_mp):\n    amplifier = eps_fs * d**2\nelse:\n    amplifier = eps_mp * d**4\nreturn k * (e_elec + amplifier)',
      explain: 'Trong main(), lệnh e_tx(config["packet_bits"], distance, **radio) truyền 4000 vào tham số k. Ở 30 m, hàm dùng d² và trả về 0,000236 J. Terminal đổi kết quả sang 236 µJ.',
      next: 'Xem bài kiểm thử'
    },
    {
      file: 'tests/test_radio.py', symbol: '✓', name: 'Kiểm thử', value: '≈ 236 µJ',
      title: 'Đối chiếu với kết quả đã biết', line: 6,
      code: 'def test_reference_packet():\n    assert e_tx(4000, 30) == pytest.approx(236e-6)\n    assert e_rx(4000) == pytest.approx(200e-6)\n    assert e_tx(4000, 100) == pytest.approx(720e-6)',
      explain: 'Bài test tự truyền 4000 và 30 vào e_tx. pytest.approx kiểm tra kết quả gần bằng 236 × 10⁻⁶ J, có chừa sai số cho phép tính số thực. Hai dòng sau kiểm tra thu gói và phát ở 100 m.',
      next: 'Chạy lệnh trong terminal'
    }
  ];
  let step = $derived(steps[selected]);

  function advance() {
    if (selected < steps.length - 1) {
      selected++;
    } else {
      document.getElementById('code-terminal-heading')?.focus();
    }
  }
</script>

<Lab title="Đường đi của số 4.000" label="Mã nguồn Python">
  {#snippet evidence()}
    <div class="lab-scene-wrap source-board">
      <div class="file-flow" role="group" aria-label="Chọn tệp để theo dõi giá trị">
        {#each steps as file, index}
          <button type="button" class:current={selected === index} aria-pressed={selected === index}
            aria-label={file.name + ', ' + file.file} onclick={() => selected = index}>
            <svg viewBox="0 0 53 63" aria-hidden="true">
              <path d="M9 9h26l11 11v36H9Z" fill="#d5d6c5" />
              <path d="M6.5 5.5h25L44 18v35.5H6.5Z" fill="var(--sheet)" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" />
              <path d="M31.5 6v12.5h12M13 43h21M13 47h14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
              <text x="23.5" y="36" text-anchor="middle">{file.symbol}</text>
            </svg>
            <span>{file.file.split('/')[1]}</span>
            <small>{file.value}</small>
          </button>
        {/each}
      </div>
      <div class="source-reader" aria-label="Đoạn trích mã nguồn">
        <div class="reader-heading"><Icon name="code" size={16} /><span>{step.file}</span></div>
        <pre><code>{#each step.code.split('\n') as line, index}<span class="source-line"><i aria-hidden="true">{step.line + index}</i><span>{line}</span></span>{/each}</code></pre>
      </div>
    </div>
  {/snippet}
  <div class="lab-body">
    <div aria-live={active ? 'polite' : 'off'} aria-atomic="true" class="step-copy">
      <span class="file-progress">Tệp {selected + 1}/{steps.length} ({step.name})</span>
      <h3>{step.title}</h3>
      <p>{step.explain}</p>
    </div>
    <div class="actions">
      <Button onclick={advance}>{step.next}<Icon name="arrow-right" size={16}/></Button>
      {#if selected > 0}<Button variant="ghost" onclick={() => selected--}>Tệp trước</Button>{/if}
    </div>
  </div>
</Lab>

<style>
  .source-board { display: grid; gap: 1.05rem; align-content: center; }
  .file-flow { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); align-items: start; }
  .file-flow button { position: relative; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: .3rem; color: var(--color-muted-foreground); border-radius: .4rem; padding: .35rem .1rem; --sheet: #faf9ed; }
  .file-flow button:hover { color: #213e76; --sheet: #e7edfa; }
  .file-flow button.current { color: #223f7b; --sheet: #f4d688; }
  .file-flow button:not(:last-child)::after { position: absolute; content: '→'; top: 33%; left: 100%; transform: translate(-50%, -50%); font-size: 1.1rem; font-weight: 500; color: #798780; }
  .file-flow svg { width: clamp(2.25rem, 4vw, 3.15rem); }
  .file-flow svg text { font: bold 17px var(--font-mono); fill: currentColor; }
  .file-flow button > span { font: 600 clamp(.75rem, 1vw, .85rem)/1.4 var(--font-mono); overflow-wrap: anywhere; }
  .file-flow button > small { color: var(--color-muted-foreground); font: 500 .71rem/1.3 var(--font-sans); }
  .source-reader { min-width: 0; overflow: hidden; border: 1px solid #253b47; border-radius: .6rem; background: #293342; color: #fafaf1;  }
  .reader-heading { display: flex; align-items: center; gap: .55rem; min-height: 2.45rem; background: #364353; border-bottom: 1px solid #52636a; padding: .45rem .7rem; font: 500 .8rem var(--font-mono); color: #f3e6b9; }
  pre { padding: .8rem 0; background: none; border: none; border-radius: 0; box-shadow: none; color: #f3f3e9; }
  .source-line { display: grid; grid-template-columns: 1.45rem minmax(0,1fr); gap: .5rem; padding: .07rem .65rem; font: .8rem/1.65 var(--font-mono); }
  .source-line i { font: inherit; color: #aab7b7; user-select: none; }
  .source-line span { white-space: pre-wrap; overflow-wrap: anywhere; }
  .step-copy { display: grid; gap: .45rem; }
  .file-progress { color: var(--blue-ink); font: 600 .76rem/1.4 var(--font-mono); }
  @media (max-width: 28rem) {
    .file-flow { grid-template-columns: repeat(2,minmax(0,1fr)); gap: .5rem; }
    .file-flow button { align-items: flex-start; padding: .45rem .5rem; background: var(--surface-soft); }
    .file-flow button.current { background: var(--surface-blue); }
    .file-flow button:not(:last-child)::after { display: none; }
  }
  @media (max-width: 23rem) {
    .file-flow button > span { font-size: .75rem; }
    .source-line { gap: .2rem; padding-inline: .35rem; }
  }
</style>
