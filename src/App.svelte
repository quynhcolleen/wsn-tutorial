<script lang="ts">
  import { flushSync, tick } from 'svelte';
  import Button from './lib/ui/Button.svelte';
  import Dialog from './lib/ui/Dialog.svelte';
  import Icon from './lib/ui/Icon.svelte';
  import Glossary from './lib/Glossary.svelte';
  import Supplement from './lib/Supplement.svelte';
  import Garden from './lib/labs/Garden.svelte';
  import Battery from './lib/labs/Battery.svelte';
  import Routing from './lib/labs/Routing.svelte';
  import Clock from './lib/labs/Clock.svelte';
  import Radio from './lib/labs/Radio.svelte';
  import Code from './lib/labs/Code.svelte';
  import Experiments from './lib/labs/Experiments.svelte';

  const lessons = [
    { id: 'khu-vuon', name: 'Khu vườn', topic: 'Truyền số đo', title: 'Số đo về nhà bằng cách nào?', intro: 'Một chiếc nhiệt kế ở ngoài vườn. Một màn hình ở trong nhà. Hãy gửi một số đo, rồi thử lại khi nhiệt kế nằm ngoài tầm phát.', view: Garden },
    { id: 'pin', name: 'Pin', topic: 'Năng lượng của nút', title: 'Máy nào cạn pin trước?', intro: 'Hai nhiệt kế gửi qua cùng một máy giữa. Theo dõi pin ngay lúc từng máy phát hoặc nhận gói để tìm ra máy làm nhiều việc nhất.', view: Battery },
    { id: 'chon-duong', name: 'Định tuyến', topic: 'Quyết định ở mỗi nút', title: 'Gói nên đi đường nào?', intro: 'Có hai lối từ A về nhà. Hãy chọn đường cho hai gói liên tiếp rồi xem lượng pin còn lại ảnh hưởng thế nào đến lần gửi sau.', view: Routing },
    { id: 'dong-ho', name: 'Đồng hồ', topic: 'Mô phỏng sự kiện', title: 'Một gói mất bao lâu để đến nhà?', intro: 'Đi từng sự kiện cùng chiếc đồng hồ mô phỏng. Đổi giới hạn số chặng để tìm ra lúc gói phải dừng.', view: Clock },
    { id: 'phep-tinh', name: 'Radio', topic: 'Mô hình năng lượng', title: 'Gửi xa hơn tốn bao nhiêu pin?', intro: 'Đổi khoảng cách và độ dài gói, rồi đọc đồ thị để so sánh năng lượng phát với năng lượng thu.', view: Radio },
    { id: 'ma-nguon', name: 'Mã nguồn', topic: 'Đọc và chạy Python', title: 'Con số 4.000 đi qua những tệp nào?', intro: 'Lần theo kích thước một gói từ cấu hình đến phép tính radio. Sau đó, đối chiếu kết quả với một bài kiểm thử trong dự án WSN.', view: Code },
    { id: 'thi-nghiem', name: 'Thí nghiệm', topic: 'Đo và kiểm tra mạng', title: 'Năm gói đi, mấy gói đến?', intro: 'Đọc nhật ký của từng gói để tính tỷ lệ giao thành công. Sau đó, hãy tự nối các máy trong một mạng nhỏ.', view: Experiments }
  ];

  const indexFromHash = () => Math.max(0, lessons.findIndex(lesson => location.hash === '#' + lesson.id));
  let current = $state(indexFromHash());
  let drawer = $state<HTMLDialogElement>();
  let glossary = $state<HTMLDialogElement>();
  let main: HTMLElement;
  let headings: HTMLHeadingElement[] = [];
  let printing = $state(false);
  let openedForPrint: HTMLDetailsElement[] = [];
  function preparePrint() {
    if (printing) return;
    flushSync(() => { printing = true; });
    openedForPrint = Array.from(main.querySelectorAll<HTMLDetailsElement>('details:not([open])'));
    for (const detail of openedForPrint) detail.open = true;
  }
  function finishPrint() {
    for (const detail of openedForPrint) detail.open = false;
    openedForPrint = [];
    printing = false;
  }
  let navigateToken = 0;
  let chapterMotion: Animation | undefined;

  $effect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => { if (preference.matches) chapterMotion?.cancel(); };
    preference.addEventListener('change', stop);
    return () => {
      preference.removeEventListener('change', stop);
      chapterMotion?.cancel();
    };
  });

  async function navigate() {
    const token = ++navigateToken;
    chapterMotion?.cancel();
    current = indexFromHash();
    drawer?.close();
    await tick();
    if (token !== navigateToken) return;
    window.scrollTo(0, 0);
    headings[current]?.focus({ preventScroll: true });
    const chapter = headings[current]?.closest('section');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof chapter?.animate === 'function') {
      chapterMotion = chapter.animate(
        [{ opacity: 0.75, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 200, easing: 'cubic-bezier(.22,.65,.32,1)' }
      );
    }
  }

  function chapterClick(event: MouseEvent) {
    if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && (event.currentTarget as HTMLAnchorElement).hash === location.hash) {
      event.preventDefault();
      void navigate();
    }
  }

  function skip(event: MouseEvent) {
    event.preventDefault();
    main.focus();
  }
</script>

<svelte:head>
  <title>{lessons[current].name} | Sổ tay mạng cảm biến</title>
</svelte:head>
<svelte:window onhashchange={navigate}
  onpointerdown={() => document.documentElement.setAttribute('data-pointer-focus', '')}
  onkeydown={(event) => {
    if (event.key === 'Tab' || event.key.startsWith('Arrow')) document.documentElement.removeAttribute('data-pointer-focus');
  }}
  onbeforeprint={preparePrint} onafterprint={finishPrint} />

{#snippet lessonNavigation(expanded = false)}
  <nav aria-label="Mục lục bài học" class="lesson-nav">
    <ol>
      {#each lessons as lesson, index (lesson.id)}
        <li>
          <a href={'#' + lesson.id} aria-current={index === current ? 'page' : undefined} onclick={chapterClick}>
            {#if expanded}<span class="lesson-number">{index + 1}</span>{/if}
            <span>{expanded ? lesson.title : lesson.name}</span>
          </a>
        </li>
      {/each}
    </ol>
  </nav>
{/snippet}

<a class="skip-link" href="#content" onclick={skip}>Đến bài học</a>
<header class="site-header">
  <div class="site-header-inner">
    <a class="brand" href="#khu-vuon" onclick={chapterClick}>
      <svg class="brand-mark" viewBox="0 0 44 44" aria-hidden="true" fill="none">
        <rect width="44" height="44" rx="10" fill="#30374d"/>
        <path d="m7 14 11-4 8 4 11-4v21l-11 4-8-4-11 4z" fill="#f4e8cd"/>
        <path d="M18 10v21l8 4V14z" fill="#c3bfad"/>
        <path d="m11 26 9-7 7 5 6-7" stroke="#9f523e" stroke-width="1.8"/>
        <g fill="#30374d"><circle cx="11" cy="26" r="2"/><circle cx="20" cy="19" r="2"/><circle cx="27" cy="24" r="2"/><circle cx="33" cy="17" r="2"/></g>
      </svg>
      <span>Sổ tay mạng cảm biến</span>
    </a>
    <div class="course-rail">{@render lessonNavigation()}</div>
    <div class="header-controls">
      <Button variant="ghost" class="mobile-menu" aria-haspopup="dialog" onclick={() => drawer?.showModal()} aria-controls="lesson-drawer"><Icon name="list" size={17}/>Mục lục</Button>
      <Button variant="ghost" class="glossary-trigger" aria-haspopup="dialog" onclick={() => glossary?.showModal()} aria-controls="glossary-dialog"><Icon name="book" size={17}/>Tra từ</Button>
    </div>
  </div>
</header>

<div class="workspace">
  <main id="content" tabindex="-1" bind:this={main}>
    {#each lessons as lesson, index (lesson.id)}
      <section id={lesson.id} class="chapter" hidden={index !== current}>
        <header class="chapter-header">
          <div class="chapter-heading">
            <p class="chapter-path"><span>Bài {index + 1}/{lessons.length}</span>{lesson.topic}</p>
            <h1 tabindex="-1" bind:this={headings[index]}>{lesson.title}</h1>
          </div>
          <p class="chapter-intro">{lesson.intro}</p>
        </header>
        <lesson.view active={index === current} {...(index === 0 || index === 6 ? { printing } : {})} />
        {#if index > 0 && lesson.id !== 'thi-nghiem'}
          <div class="reference-notes"><Supplement chapter={lesson.id} /></div>
        {/if}
        {#if index === 0}
          <aside class="project-note">
            <h2>Đồ án WSN nghiên cứu gì?</h2>
            <p>Đồ án so sánh bốn cách định tuyến trong mạng cảm biến không dây. Mỗi cách chọn đường ảnh hưởng đến tỷ lệ giao gói, độ trễ, năng lượng và thời điểm máy đầu tiên hết pin.</p>
            <a href="#ma-nguon" onclick={chapterClick}>Khám phá mã nguồn <Icon name="arrow-right" size={15}/></a>
          </aside>
        {/if}
        <nav class="chapter-pager" aria-label="Chuyển bài">
          {#if index > 0}
            <a href={'#' + lessons[index - 1].id} onclick={chapterClick}><Icon name="arrow-left" size={19}/><span><small>Bài trước</small><strong>{lessons[index - 1].name}</strong></span></a>
          {/if}
          {#if index < lessons.length - 1}
            <a class="pager-next" href={'#' + lessons[index + 1].id} onclick={chapterClick}><span><small>Bài tiếp theo</small><strong>{lessons[index + 1].name}</strong></span><Icon name="arrow-right" size={19}/></a>
          {/if}
        </nav>
      </section>
    {/each}
    <footer class="site-footer"><span>Sổ tay mạng cảm biến</span><a href="./huong-dan-wsn.html">Đọc bản HTML gốc</a></footer>
  </main>
</div>
<Dialog id="lesson-drawer" title="Mục lục bài học" drawer bind:dialog={drawer}>{@render lessonNavigation(true)}</Dialog>
<Dialog id="glossary-dialog" title="Tra từ" bind:dialog={glossary}><Glossary /></Dialog>
