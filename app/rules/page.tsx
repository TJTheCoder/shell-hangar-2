import { AppHeader } from "@/components/app-header";
import { UniversalActionReference } from "@/components/universal-action-reference";

const ruleGroups = [
  { title: "Generations", body: "W, X, Y, and Z determine HASE attributes and derived statistics. All Shells are Huge and occupy a 3×3×3 grid volume. Speed and Sensors are measured in feet." },
  { title: "Structures", body: "A Shell has seven independent AHP pools: six exterior structures and the Core. Destroyed appendages expose the Hull; destroying the Hull exposes the Core. Multiple faces share the same Hull or Core pool." },
  { title: "Damage", body: "Shared temporary HP absorbs incoming damage before Hull mitigation or Core amplification. Hull damage is divided by its current divisor and rounded down. An exposed Core takes double damage. Area damage uses one save per Shell and distributes damage across affected faces." },
  { title: "Equipment and SP", body: "Weapons and Standard Systems share total SP capacity. Equipment can be assigned to the Left Arm, Right Arm, Back, Legs, or Disk. Hull and Core are not ordinary installation locations. Destroyed equipment remains installed and returns when its structure is repaired." },
  { title: "Complexity", body: "Roll 1d10 + the Generation Complexity Bonus. Meet or exceed the item's Complexity to use it. A failed check consumes the associated action; a check that cannot fail succeeds automatically." },
  { title: "Repairs", body: "Repair costs 2 AP and restores a structure to maximum AHP, including attached equipment. It costs 1 Spare for an intact structure, 2 for a destroyed non-Core structure, and 4 for a destroyed Core." },
  { title: "Conditions", body: "Conditions apply to the Shell as a whole unless an effect specifies otherwise. Suppressed permits ordinary movement, basic weapon attacks, and simple physical interactions, while preventing special abilities, active systems, spells, and reactions." },
];

export default function RulesPage() {
  return <div className="app-shell"><AppHeader /><main id="main-content" className="page-wrap max-w-4xl"><div className="mb-6"><p className="eyebrow">Reference</p><h1 className="mt-1 text-2xl font-semibold">Shell rules</h1></div><div className="divide-y divide-border border-y border-border">{ruleGroups.map((group) => <details key={group.title} className="group"><summary className="flex cursor-pointer list-none items-center justify-between py-3 text-sm font-semibold"><span>{group.title}</span><span className="text-muted-foreground transition-transform group-open:rotate-45">+</span></summary><p className="max-w-3xl pb-4 text-sm leading-6 text-muted-foreground">{group.body}</p></details>)}</div><div className="mt-6"><UniversalActionReference /></div></main></div>;
}
