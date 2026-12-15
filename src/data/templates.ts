export const bedrockTemplates = [
  {
    id: "minimal_hud",
    name: "Minimal HUD",
    description: "A quiet centered status label with a compact backing panel.",
    content: JSON.stringify({ namespace: "forgeui", root_panel: { type: "panel", size: ["100%", "100%"], controls: [{ status_backing: { type: "panel", size: [220, 42], anchor_from: "top_middle", anchor_to: "top_middle", offset: [0, 24], controls: [{ status_text: { type: "label", text: "STATUS · READY", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } }] } }] } }, null, 2)
  },
  {
    id: "action_bar",
    name: "Action Bar",
    description: "A bottom-centered action strip with three labeled button placeholders.",
    content: JSON.stringify({ namespace: "forgeui", root_panel: { type: "panel", size: ["100%", "100%"], controls: [{ action_bar: { type: "panel", size: [360, 54], anchor_from: "bottom_middle", anchor_to: "bottom_middle", offset: [0, -28], controls: [{ action_one: { type: "button", size: [96, 36], anchor_from: "left_middle", anchor_to: "left_middle", offset: [10, 0], controls: [{ action_one_label: { type: "label", text: "ACTION 1", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } }] } }, { action_two: { type: "button", size: [96, 36], anchor_from: "center", anchor_to: "center", controls: [{ action_two_label: { type: "label", text: "ACTION 2", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } }] } }, { action_three: { type: "button", size: [96, 36], anchor_from: "right_middle", anchor_to: "right_middle", offset: [-10, 0], controls: [{ action_three_label: { type: "label", text: "ACTION 3", color: "#FFFFFF", anchor_from: "center", anchor_to: "center" } }] } }] } }] } }, null, 2)
  },
  {
    id: "toast_notice",
    name: "Toast Notice",
    description: "A top-right notification card with title and supporting text.",
    content: JSON.stringify({ namespace: "forgeui", root_panel: { type: "panel", size: ["100%", "100%"], controls: [{ notification: { type: "panel", size: [280, 76], anchor_from: "top_right", anchor_to: "top_right", offset: [-24, 24], controls: [{ notification_title: { type: "label", text: "NEW NOTIFICATION", color: "#FF9A75", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 12] } }, { notification_body: { type: "label", text: "Your message appears here.", color: "#FFFFFF", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 40] } }] } }] } }, null, 2)
  },
  {
    id: "status_panel",
    name: "Status Panel",
    description: "A left-side information panel with three editable status rows.",
    content: JSON.stringify({ namespace: "forgeui", root_panel: { type: "panel", size: ["100%", "100%"], controls: [{ player_status: { type: "panel", size: [230, 124], anchor_from: "left_middle", anchor_to: "left_middle", offset: [24, 0], controls: [{ status_heading: { type: "label", text: "PLAYER STATUS", color: "#FF9A75", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 12] } }, { status_health: { type: "label", text: "Health     100%", color: "#FFFFFF", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 44] } }, { status_energy: { type: "label", text: "Energy      85%", color: "#FFFFFF", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 70] } }, { status_level: { type: "label", text: "Level          12", color: "#FFFFFF", anchor_from: "top_left", anchor_to: "top_left", offset: [14, 96] } }] } }] } }, null, 2)
  }
];

export const bedrockComponents = [
  {
    "id": "status_card",
    "name": "Status Card",
    "category": "DISPLAY",
    "description": "Compact panel with a title and supporting status.",
    "node": {
      "type": "panel",
      "size": [
        240,
        76
      ],
      "background_color": "#292D32",
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "status_title": {
            "type": "label",
            "text": "SYSTEM STATUS",
            "color": "#F16436",
            "font_size": 12,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              14,
              12
            ]
          }
        },
        {
          "status_value": {
            "type": "label",
            "text": "All systems operational",
            "color": "#FFFFFF",
            "font_size": 16,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              14,
              38
            ]
          }
        }
      ]
    }
  },
  {
    "id": "action_button",
    "name": "Action Button",
    "category": "INTERACTION",
    "description": "Button control with a centered label.",
    "node": {
      "type": "button",
      "size": [
        148,
        42
      ],
      "background_color": "#F16436",
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "action_label": {
            "type": "label",
            "text": "CLICK TO ACTION",
            "color": "#FFFFFF",
            "font_size": 12,
            "anchor_from": "center",
            "anchor_to": "center"
          }
        }
      ]
    }
  },
  {
    "id": "section_heading",
    "name": "Section Heading",
    "category": "TYPOGRAPHY",
    "description": "A clear heading with a small accent subtitle.",
    "node": {
      "type": "panel",
      "size": [
        280,
        54
      ],
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "section_title": {
            "type": "label",
            "text": "SECTION TITLE",
            "color": "#FFFFFF",
            "font_size": 18,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              0,
              0
            ]
          }
        },
        {
          "section_subtitle": {
            "type": "label",
            "text": "A short supporting description",
            "color": "#B8BEC5",
            "font_size": 11,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              0,
              28
            ]
          }
        }
      ]
    }
  },
  {
    "id": "divider",
    "name": "Divider",
    "category": "LAYOUT",
    "description": "A thin horizontal separator line.",
    "node": {
      "type": "panel",
      "size": [
        260,
        2
      ],
      "background_color": "#777F88",
      "anchor_from": "center",
      "anchor_to": "center"
    }
  },
  {
    "id": "progress_meter",
    "name": "Progress Meter",
    "category": "DISPLAY",
    "description": "A progress track with a filled portion and percentage label.",
    "node": {
      "type": "panel",
      "size": [
        250,
        38
      ],
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "progress_track": {
            "type": "panel",
            "size": [
              250,
              8
            ],
            "background_color": "#41474E",
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              0,
              0
            ],
            "controls": [
              {
                "progress_fill": {
                  "type": "panel",
                  "size": [
                    160,
                    8
                  ],
                  "background_color": "#F16436"
                }
              }
            ]
          }
        },
        {
          "progress_text": {
            "type": "label",
            "text": "PROGRESS     64%",
            "color": "#FFFFFF",
            "font_size": 11,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              0,
              17
            ]
          }
        }
      ]
    }
  },
  {
    "id": "notice_banner",
    "name": "Notice Banner",
    "category": "FEEDBACK",
    "description": "A highlighted notification strip with a message.",
    "node": {
      "type": "panel",
      "size": [
        300,
        58
      ],
      "background_color": "#3A2A24",
      "anchor_from": "center",
      "anchor_to": "center",
      "controls": [
        {
          "notice_title": {
            "type": "label",
            "text": "NOTICE",
            "color": "#F58A62",
            "font_size": 12,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              12,
              8
            ]
          }
        },
        {
          "notice_message": {
            "type": "label",
            "text": "Your changes have been saved.",
            "color": "#FFFFFF",
            "font_size": 12,
            "anchor_from": "top_left",
            "anchor_to": "top_left",
            "offset": [
              12,
              30
            ]
          }
        }
      ]
    }
  }
] as const;
