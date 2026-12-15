# ADR-0010 · Canonical layout projection and local preferences

Accepted within OP-INC-01C v0.2 · 15 December 2026 · UX-01, UX-03–11, UX-17–18

Workspace focus uses the existing canonical grid and CSS track sizing. The earlier approach repacked tiles into a 54-cell grid during focus, which made gaps and edit coordinates change. A separate persisted focus layout would create two owners for the same tiles. Pointer and keyboard edits inside the primary focused grid use canonical coordinates. Outer section and Workspace 2 panel geometry can be adjusted through the existing explicit position and size controls. Focused geometry edits reject placements that would displace neighbours or create overflow.

Table is a view over existing scalar observations and entity IDs. Sorting stays transient. Column configuration is optional section data. Converted charts retain their chart configuration and remain inspectable. The built-in terminal starts from the destination page defaults and uses the existing dashboard loader and save flow.

General and appearance preferences have one versioned local record. Profile and notifications have separate lifecycles and storage. The legacy theme and workspace mode keys are read during migration. Forward-version or malformed preference records are retained until explicit recovery. Preference import validates the entire candidate before applying it. Dashboard, chart and calculator storage keys retain their ownership.
