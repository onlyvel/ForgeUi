import type { ProjectFile } from "../types";

export const starterFiles: ProjectFile[] = [
  { name: "hud_screen.json", path: "ui/hud_screen.json", kind: "JSON UI", content: `{
  "namespace": "forgeui",
  "root_panel": {
    "type": "panel",
    "size": ["100%", "100%"],
    "controls": [
      {
        "my_label": {
          "type": "label",
          "text": "Hello, Bedrock!",
          "color": "#FFFFFF",
          "anchor_from": "center",
          "anchor_to": "center"
        }
      }
    ]
  }
}` },
  { name: "ui_defs.json", path: "ui/ui_defs.json", kind: "JSON", content: `{
  "ui_defs": [
    "ui/hud_screen.json"
  ]
}` },
  { name: "manifest.json", path: "manifest.json", kind: "Manifest", content: `{
  "format_version": 2,
  "header": {
    "name": "My ForgeUi Project",
    "description": "A Minecraft Bedrock UI project",
    "uuid": "00000000-0000-4000-8000-000000000001",
    "version": [1, 0, 0],
    "min_engine_version": [1, 21, 0]
  },
  "modules": [
    {
      "type": "resources",
      "uuid": "00000000-0000-4000-8000-000000000002",
      "version": [1, 0, 0]
    }
  ]
}` },
];
