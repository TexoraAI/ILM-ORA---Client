// Sample data (demo mode). Replace with API data when the backend is connected.
export const CURRENT_USER = 'Super Admin';

export const SAMPLE_PAGES = {
  "overview": {
    "title": "Overview",
    "sub": "Full control of the workshops platform: payments, students, certificates, content.",
    "stats": [
      [
        "card",
        "Rs 1.26L",
        "Monthly revenue",
        "Is mahine",
        "g"
      ],
      [
        "users",
        "128",
        "Enrollments",
        "3 cohorts",
        "p"
      ],
      [
        "tag",
        "3",
        "Pending refunds",
        "",
        "y"
      ],
      [
        "chart",
        "74%",
        "Completion rate",
        "",
        "b"
      ],
      [
        "award",
        "52",
        "Certificates issued",
        "",
        "p"
      ],
      [
        "chart",
        "71%",
        "Seats filled",
        "",
        "g"
      ]
    ],
    "blocks": [
      {
        "t": "cols",
        "w": 6,
        "title": "Revenue",
        "sub": "Monthly earnings (Rs thousand)",
        "tag": "Rs 126K this month",
        "d": [
          [
            "Jun",
            42
          ],
          [
            "Jul",
            58
          ],
          [
            "Aug",
            71
          ],
          [
            "Sep",
            88
          ],
          [
            "Oct",
            104
          ],
          [
            "Nov",
            126
          ]
        ]
      },
      {
        "t": "bars",
        "w": 6,
        "title": "Top workshops by revenue",
        "c": "g",
        "d": [
          [
            "Java Full-Stack",
            92,
            "Rs 51K"
          ],
          [
            "Cloud Security",
            70,
            "Rs 40K"
          ],
          [
            "Ethical Hacking",
            45,
            "Rs 26K"
          ],
          [
            "Prompt Eng.",
            10,
            "Free"
          ]
        ]
      }
    ]
  },
  "payments": {
    "title": "Payments",
    "sub": "All platform revenue.",
    "stats": [
      [
        "card",
        "Rs 1.26L",
        "Collected",
        "",
        "g"
      ],
      [
        "clock",
        "2",
        "Pending",
        "",
        "y"
      ],
      [
        "tag",
        "4",
        "Failed",
        "",
        "r"
      ]
    ],
    "blocks": [
      {
        "t": "table",
        "title": "Recent payments",
        "head": [
          "ID",
          "Student",
          "Workshop",
          "Amount",
          "Status",
          "Action"
        ],
        "rows": [
          [
            "PAY-9021",
            "Aman Khan",
            "Java Full-Stack",
            "Rs 199",
            "#g Success",
            "!Receipt"
          ],
          [
            "PAY-9023",
            "Rahul Verma",
            "Java Full-Stack",
            "Rs 199",
            "#y Pending",
            "!Check"
          ],
          [
            "PAY-9031",
            "Dev Patel",
            "Cloud Security",
            "Rs 4,999",
            "#r Failed",
            "!Enroll manually"
          ]
        ]
      },
      {
        "t": "list",
        "title": "Gateway",
        "items": [
          [
            "Payment gateway",
            "Webhook connected",
            "#g Live"
          ],
          [
            "Invoices and GST",
            "Auto-generate",
            "#g On"
          ]
        ]
      }
    ]
  },
  "refunds": {
    "title": "Refunds & Coupons",
    "sub": "Approve any refund and create coupons.",
    "btn": "New coupon",
    "blocks": [
      {
        "t": "table",
        "w": 6,
        "title": "Refund requests",
        "head": [
          "Student",
          "Amount",
          "Window",
          "Action"
        ],
        "rows": [
          [
            "Rahul Verma",
            "Rs 199",
            "#g In window",
            "!Approve|Reject"
          ],
          [
            "Dev Patel",
            "Rs 4,999",
            "#r Closed",
            "!Override|Reject"
          ]
        ]
      },
      {
        "t": "table",
        "w": 6,
        "title": "Coupons",
        "head": [
          "Code",
          "Discount",
          "Used",
          "Status"
        ],
        "rows": [
          [
            "LAUNCH50",
            "50%",
            "18",
            "#g Active"
          ],
          [
            "COLLEGE20",
            "20%",
            "9",
            "#g Active"
          ],
          [
            "EARLY10",
            "10%",
            "40",
            "#n Expired"
          ]
        ]
      }
    ],
    "add": {
      "t": 1,
      "title": "New coupon",
      "fields": [
        [
          "Code",
          "",
          "text",
          "",
          1
        ],
        [
          "Discount %",
          "10"
        ],
        [
          "Max uses",
          "100"
        ]
      ],
      "row": [
        "{0}",
        "{1}%",
        "0",
        "#g Active"
      ],
      "ok": "Coupon created."
    }
  },
  "certs": {
    "title": "Certificates",
    "sub": "Issue, revoke and templates.",
    "blocks": [
      {
        "t": "table",
        "title": "Issued",
        "head": [
          "ID",
          "Student",
          "Workshop",
          "Status",
          "Action"
        ],
        "rows": [
          [
            "ILM-8F2K1Q",
            "Sana Qureshi",
            "Java Full-Stack",
            "#g Valid",
            "!Revoke"
          ],
          [
            "ILM-3D9X7A",
            "Neha Das",
            "Java Full-Stack",
            "#g Valid",
            "!Revoke"
          ],
          [
            "ILM-1B4C2M",
            "Dev Patel",
            "Cloud Security",
            "#r Revoked",
            "!Restore"
          ]
        ]
      },
      {
        "t": "form",
        "title": "Template",
        "fields": [
          [
            "Signed by",
            "M. Shibli, Co-Founder"
          ],
          [
            "Verify URL",
            "ilmora.texora.ai/verify"
          ]
        ],
        "inl": 1
      }
    ]
  },
  "roles": {
    "title": "Roles & Permissions",
    "sub": "Who is allowed to do what.",
    "btn": "Add user",
    "blocks": [
      {
        "t": "table",
        "w": 6,
        "title": "Team",
        "head": [
          "User",
          "Role",
          "Status"
        ],
        "rows": [
          [
            "Prachi Sharan",
            "Admin",
            "#g Active"
          ],
          [
            "Yash Kumar",
            "Admin",
            "#g Active"
          ],
          [
            "Shareef",
            "Trainer",
            "#g Active"
          ],
          [
            "Raghib",
            "Trainer",
            "#g Active"
          ]
        ]
      },
      {
        "t": "table",
        "w": 6,
        "title": "Permissions",
        "head": [
          "Permission",
          "Trainer",
          "Admin",
          "Super"
        ],
        "rows": [
          [
            "Review projects",
            "#g Yes",
            "#g Yes",
            "#g Yes"
          ],
          [
            "Issue certificate",
            "#n No",
            "#g Yes",
            "#g Yes"
          ],
          [
            "Approve refund",
            "#n No",
            "#g Yes",
            "#g Yes"
          ],
          [
            "Revoke certificate",
            "#n No",
            "#n No",
            "#g Yes"
          ],
          [
            "Edit settings",
            "#n No",
            "#n No",
            "#g Yes"
          ]
        ]
      }
    ],
    "add": {
      "t": 0,
      "title": "Add user",
      "fields": [
        [
          "Name",
          "",
          "text",
          "",
          1
        ],
        [
          "Email",
          "",
          "text",
          "",
          1
        ],
        [
          "Role",
          "Trainer",
          "select",
          [
            "Admin",
            "Trainer"
          ]
        ]
      ],
      "row": [
        "{0}",
        "{2}",
        "#b Invited"
      ],
      "ok": "Invite sent."
    }
  },
  "settings": {
    "title": "Settings",
    "sub": "Platform settings.",
    "blocks": [
      {
        "t": "form",
        "title": "Platform",
        "fields": [
          [
            "Refund window (hours)",
            "24"
          ],
          [
            "Payment gateway",
            "Razorpay",
            "select",
            [
              "Razorpay",
              "Stripe"
            ]
          ],
          [
            "Sender email",
            "ilmora@texora.ai"
          ],
          [
            "2FA for admins",
            "Required",
            "select",
            [
              "Required",
              "Optional"
            ]
          ],
          [
            "Session timeout (min)",
            "30"
          ]
        ],
        "inl": 1
      }
    ]
  },
  "reports": {
    "title": "Reports",
    "sub": "Numbers for the whole platform.",
    "stats": [
      [
        "card",
        "Rs 1.26L",
        "Revenue",
        "",
        "g"
      ],
      [
        "tag",
        "Rs 5.2K",
        "Refunds",
        "",
        "r"
      ],
      [
        "chart",
        "Rs 1.21L",
        "Net",
        "",
        "p"
      ]
    ],
    "blocks": [
      {
        "t": "cols",
        "w": 6,
        "title": "Revenue",
        "sub": "Rs thousand",
        "d": [
          [
            "Jun",
            42
          ],
          [
            "Jul",
            58
          ],
          [
            "Aug",
            71
          ],
          [
            "Sep",
            88
          ],
          [
            "Oct",
            104
          ],
          [
            "Nov",
            126
          ]
        ]
      },
      {
        "t": "bars",
        "w": 6,
        "title": "Trainer performance",
        "sub": "Student completion",
        "c": "g",
        "d": [
          [
            "Shareef",
            78,
            "78%"
          ],
          [
            "Raghib",
            71,
            "71%"
          ],
          [
            "Vishesh",
            64,
            "64%"
          ]
        ]
      }
    ]
  },
  "audit": {
    "title": "Audit Log",
    "sub": "Who changed what.",
    "blocks": [
      {
        "t": "table",
        "title": "Recent activity",
        "head": [
          "Time",
          "Who",
          "Action",
          "Target"
        ],
        "rows": [
          [
            "09:12",
            "Prachi Sharan",
            "Approved refund",
            "PAY-9021"
          ],
          [
            "09:40",
            "Super Admin",
            "Changed price to Rs 199",
            "Java Full-Stack"
          ],
          [
            "10:05",
            "Shareef",
            "Approved project",
            "Aman Khan, REST API"
          ],
          [
            "10:30",
            "Super Admin",
            "Revoked certificate",
            "ILM-1B4C2M"
          ]
        ]
      }
    ]
  }
};
