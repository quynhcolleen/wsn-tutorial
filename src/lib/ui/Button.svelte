<script lang="ts">
  import { cn } from '../utils';
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Props = HTMLButtonAttributes & {
    variant?: 'default' | 'outline' | 'ghost';
    children?: Snippet;
    ref?: HTMLButtonElement;
  };

  let { variant = 'default', children, class: className, type = 'button', ref = $bindable(), ...props }: Props = $props();
</script>

<button {...props} {type} data-slot="button" bind:this={ref} class={cn('button', `button--${variant}`, className)}>
  {@render children?.()}
</button>
