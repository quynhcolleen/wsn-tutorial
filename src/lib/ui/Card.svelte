<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../utils';
  let { ref = $bindable(null), class: className, children, ...props }:
    HTMLAttributes<HTMLDivElement> & { ref?: HTMLDivElement | null } = $props();
</script>

<div bind:this={ref} data-slot="card" class={cn('group/card flex flex-col bg-card text-foreground', className)} {...props}>
  {@render children?.()}
</div>
