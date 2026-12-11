import { useState } from "react";
import { createRoot } from "react-dom/client";
import "../../../site/v1/bv.css";
import "../../../site/v1/bv.mjs"; // client-only app: importing wires the page and watches for markup React adds later

// bv.js owns aria-selected, the panels' hidden flag and the dialog/menu open state. React renders the starting values and never
// changes them afterwards, so re-renders leave bv.js's changes alone (uncontrolled), and bv:* events carry the news back to React.
function Demo({ id, onSelect }) {
  return (
    <section id={`demo-${id}`} className="bv-stack">
      <div className="bv-tabs" role="tablist">
        <button type="button" className="bv-tab" role="tab" aria-selected="true" aria-controls={`one-${id}`}>Overview</button>
        <button type="button" className="bv-tab" role="tab" aria-selected="false" aria-controls={`two-${id}`}>Details</button>
      </div>
      <div className="bv-tabpanel" id={`one-${id}`} role="tabpanel">Overview panel ({id})</div>
      <div className="bv-tabpanel" id={`two-${id}`} role="tabpanel" hidden>Details panel ({id})</div>
      <div className="bv-cluster">
        <button type="button" className="bv-btn" commandfor={`dlg-${id}`} command="show-modal">Open dialog</button>
        <button type="button" className="bv-btn" popoverTarget={`menu-${id}`} aria-haspopup="menu">Menu</button>
      </div>
      <div className="bv-menu" id={`menu-${id}`} popover="auto" role="menu">
        <button type="button" role="menuitem" onClick={() => onSelect(`${id}:edit`)}>Edit</button>
      </div>
      <dialog className="bv-dialog" id={`dlg-${id}`} aria-labelledby={`dlg-title-${id}`}>
        <div className="bv-dialog__head"><span id={`dlg-title-${id}`}>Dialog {id}</span> <button type="button" className="bv-window__btn" aria-label="Close" commandfor={`dlg-${id}`} command="close">x</button></div>
        <div className="bv-dialog__body"><p>Hello from React</p></div>
      </dialog>
    </section>
  );
}

function App() {
  const [renders, setRenders] = useState(0);
  const [late, setLate] = useState(false);
  const [picked, setPicked] = useState("");
  return (
    <main className="bv-container bv-stack">
      <h1>bv.js in React</h1>
      <div className="bv-cluster">
        <button type="button" className="bv-btn" id="rerender" onClick={() => setRenders(renders + 1)}>Re-render ({renders})</button>
        <button type="button" className="bv-btn" id="add" onClick={() => setLate(true)}>Add section</button>
        <output id="picked">{picked}</output>
      </div>
      <Demo id="a" onSelect={setPicked} />
      {late && <Demo id="late" onSelect={setPicked} />}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
