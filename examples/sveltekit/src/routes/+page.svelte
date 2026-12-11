<script>
  import Demo from "$lib/Demo.svelte";

  let renders = $state(0);
  let late = $state(false);
  let picked = $state("");
</script>

<main class="bv-container bv-stack">
  <h1>bv.js in SvelteKit</h1>
  <div class="bv-cluster">
    <button class="bv-btn" id="rerender" onclick={() => renders++}>Re-render ({renders})</button>
    <button class="bv-btn" id="add" onclick={() => (late = true)}>Add section</button>
    <output id="picked">{picked}</output>
  </div>
  <Demo id="a" onpick={(v) => (picked = v)} />
  {#if late}<Demo id="late" onpick={(v) => (picked = v)} />{/if}
</main>
