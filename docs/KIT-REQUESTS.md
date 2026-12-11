# Asking the kit for something

For any app (Receitas, Sumo Duel, Moni…) that needs something the kit doesn't have or gets wrong. One request = one
task in the task list, in project `ui`. The app does **not** build it itself in the meantime.

## When to file
- A part is missing (the app would have to hand-build it), or a kit part has a bug.
- A kit part can't express what the app needs (a token, a size, a state, an event).
- `app-conventions.py` or `kit-audit.py` flags something the app can't fix with existing kit parts.

**Not** a kit request: the app's own content (a game board, a recipe photo layout). Build that in the app from kit
tokens and layout primitives. A different *look* for one app is never a request either: apps change tokens only.

## How
```sh
~/personal/scripts/todo.sh add "Kit: <part> <what is missing or wrong>" -p ui -w claude -k bug|idea -a UI -r normal \
  -l "<link to the app screen or screenshot>" \
  -n "From: <app> <screen>. Need: <what the screen must do>. Kit today: <closest part, or none>. In the app now: <file:line of the workaround, or none>. Done when: <one check>"
```
- **Title** (max 200 chars) says the part and the gap, e.g. `Kit: bv-stat has no note line under the number`.
- `-k bug` when a kit part is wrong, `-k idea` when something is missing. The user picks which ideas get built.
- `-r urgent` only if the app can't ship without it.
- Attach a screenshot (or a link to the live screen): the user decides from pictures, not prose.
- One gap per task. Five gaps = five tasks.

## How clear
Clear enough that a worker who has never seen the app can build it from the task alone:
1. **Need**, as behaviour, not CSS: "the number needs a small grey note under it", not "add margin-top: 4px".
2. **Kit today**: what you tried and why it falls short. "Nothing close" is a valid answer.
3. **Done when**: one check you can see, e.g. "the stat demo on /data shows a note line in light and dark".

## Meanwhile, in the app
Use the closest kit part as is and add a `// kit: #<task>` comment where it falls short. No overrides, no hand-built
copy: `app-conventions.py` fails those. When the kit release ships the part, re-vendor and remove the comment.

## What happens next
Bugs go into the next kit chunk. Ideas wait for the user's yes or no. Either way it ships in a kit release (CHANGELOG
names the task), and the app picks it up by re-vendoring.
