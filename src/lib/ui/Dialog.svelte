<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';

  let { id, title, drawer = false, children, dialog = $bindable() }: {
    id: string; title: string; drawer?: boolean; children: Snippet; dialog?: HTMLDialogElement
  } = $props();

  function dismissOnBackdrop(node: HTMLDialogElement) {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    function outside(event: MouseEvent) {
      if (event.target !== node) return false;
      const { left, right, top, bottom } = node.getBoundingClientRect();
      return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
    }
    function press(event: PointerEvent) { pressedOutside = event.button === 0 && outside(event); }
    function cancel() { pressedOutside = false; }
    function click(event: MouseEvent) {
      if (pressedOutside && outside(event) && node.open) node.close();
      cancel();
    }
    node.addEventListener('pointerdown', press);
    node.addEventListener('pointercancel', cancel);
    node.addEventListener('close', cancel);
    node.addEventListener('click', click);
    return { destroy() {
      node.removeEventListener('pointerdown', press);
      node.removeEventListener('pointercancel', cancel);
      node.removeEventListener('close', cancel);
      node.removeEventListener('click', click);
    } };
  }
</script>

<dialog bind:this={dialog} {id} class:drawer class="dialog" closedby="any" use:dismissOnBackdrop
  aria-labelledby={id + '-title'} data-slot={drawer ? 'sheet-content' : 'dialog-content'}>
  <header class="dialog-header">
    <h2 id={id + '-title'}>{title}</h2>
    <Button autofocus variant="ghost" aria-label="Đóng" class="icon-button" onclick={() => dialog?.close()}>
      <Icon name="x" />
    </Button>
  </header>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users focus the reading area to scroll the definitions.) -->
  <div class="dialog-scroll" role="region" aria-labelledby={id + '-title'} tabindex={drawer ? undefined : 0}>
    {@render children()}
  </div>
</dialog>
