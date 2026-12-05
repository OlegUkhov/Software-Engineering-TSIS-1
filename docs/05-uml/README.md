# UML and diagram sources

Editable sources for the design document (`../04-design.md`).

| File | Notation | Diagram | Covers |
|---|---|---|---|
| `sitemap.mmd` | Mermaid | Sitemap (flowchart) | FR-01, FR-02, FR-13 |
| `use-case.puml` | PlantUML | Use-case diagram | FR-01…FR-13 |
| `sequence-language-switch.mmd` | Mermaid | Sequence: language switch | FR-03, FR-04, AC-01, AC-02 |
| `sequence-contact-form.mmd` | Mermaid | Sequence: contact form | FR-10, AC-10…AC-12 |
| `component.puml` | PlantUML | Component / deployment view | architecture, C-1 |
| `class-js-modules.mmd` | Mermaid | Class diagram of JS modules | NFR-07 |

## Rendering

- Mermaid: paste into https://mermaid.live, or run `npx -p @mermaid-js/mermaid-cli mmdc -i <file>.mmd -o <file>.svg`. GitHub also renders the copies embedded in `04-design.md`.
- PlantUML: `java -jar plantuml.jar <file>.puml` (produces PNG), or the PlantUML plugin of an IDE.

Rendered images for the report go to `rendered/` (created when the report is assembled).
