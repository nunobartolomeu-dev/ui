<script>
  // bv.js owns aria-selected, the panels' hidden flag and the dialog/menu open state: Svelte renders the starting values and never
  // updates them (no reactive bindings on those attributes), so state changes elsewhere leave bv.js's changes alone.
  let { id, onpick } = $props();
</script>

<section id="demo-{id}" class="bv-stack">
  <div class="bv-tabs" role="tablist">
    <button class="bv-tab" role="tab" aria-selected="true" aria-controls="one-{id}">Overview</button>
    <button class="bv-tab" role="tab" aria-selected="false" aria-controls="two-{id}">Details</button>
  </div>
  <div class="bv-tabpanel" id="one-{id}" role="tabpanel">Overview panel ({id})</div>
  <div class="bv-tabpanel" id="two-{id}" role="tabpanel" hidden>Details panel ({id})</div>
  <div class="bv-cluster">
    <button class="bv-btn" commandfor="dlg-{id}" command="show-modal">Open dialog</button>
    <button class="bv-btn" popovertarget="menu-{id}" aria-haspopup="menu">Menu</button>
  </div>
  <div class="bv-menu" id="menu-{id}" popover="auto" role="menu">
    <button role="menuitem" onclick={() => onpick(`${id}:edit`)}>Edit</button>
  </div>
  <dialog class="bv-dialog" id="dlg-{id}" aria-labelledby="dlg-title-{id}">
    <div class="bv-dialog__head"><span id="dlg-title-{id}">Dialog {id}</span> <button class="bv-window__btn" aria-label="Close" commandfor="dlg-{id}" command="close">x</button></div>
    <div class="bv-dialog__body"><p>Hello from Svelte</p></div>
  </dialog>
</section>
