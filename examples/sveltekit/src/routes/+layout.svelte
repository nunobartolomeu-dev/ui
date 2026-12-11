<script>
  import { onMount } from "svelte";
  import "../../../../site/v1/bv.css";

  let { children } = $props();
  // bv.mjs touches `document` on import, so it loads on the client only (never during prerender/SSR).
  onMount(() => { import("../../../../site/v1/bv.mjs"); });
</script>

{@render children()}
