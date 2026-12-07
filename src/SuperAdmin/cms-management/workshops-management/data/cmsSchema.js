// Schema and seed content for the sections of the public Workshops page.
export const CMS_SCHEMA = {
  "sections": [
    {
      "id": "offer",
      "name": "Offer strip",
      "group": "Homepage & Hero",
      "desc": "Top banner: limited seats, cohort, price and countdown.",
      "fields": [
        {
          "key": "banner",
          "label": "Banner text",
          "type": "text"
        },
        {
          "key": "cohort",
          "label": "Cohort / batch info",
          "type": "text"
        },
        {
          "key": "startsAt",
          "label": "Cohort start (shows countdown)",
          "type": "datetime",
          "help": "Empty = countdown hidden."
        },
        {
          "key": "price",
          "label": "Offer price (INR)",
          "type": "number"
        },
        {
          "key": "original",
          "label": "Original price (INR)",
          "type": "number"
        },
        {
          "key": "registerSlug",
          "label": "Registration slug (Featured Program)",
          "type": "program",
          "help": "Chosen from Featured Programs. No duplicate workshop record is created."
        },
        {
          "key": "batchNote",
          "label": "Batch note",
          "type": "text"
        },
        {
          "key": "refund",
          "label": "Refund note",
          "type": "textarea"
        }
      ],
      "seed": {
        "banner": "LIMITED SEATS: Register now at the launch price",
        "cohort": "Next cohort: 26 Dec",
        "startsAt": "",
        "price": 199,
        "original": 9999,
        "registerSlug": "java-full-stack",
        "batchNote": "Batch 1 price. Increases from the next batch.",
        "refund": "Refund within 24 hours of session start"
      }
    },
    {
      "id": "hero",
      "name": "Hero",
      "group": "Homepage & Hero",
      "desc": "Headline, description, media, CTAs, statistics, next session.",
      "fields": [
        {
          "key": "headline",
          "label": "Headline",
          "type": "text"
        },
        {
          "key": "subtitle",
          "label": "Subtitle",
          "type": "text"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "textarea"
        },
        {
          "key": "bgImage",
          "label": "Hero / background image",
          "type": "image"
        },
        {
          "key": "video",
          "label": "Hero video (mp4)",
          "type": "video"
        },
        {
          "key": "primaryText",
          "label": "Primary button text",
          "type": "text"
        },
        {
          "key": "primaryLink",
          "label": "Primary button link",
          "type": "text",
          "help": "Empty = registration slug of the offer."
        },
        {
          "key": "secondaryText",
          "label": "Secondary button text",
          "type": "text"
        },
        {
          "key": "secondaryLink",
          "label": "Secondary button link",
          "type": "text"
        },
        {
          "key": "stats",
          "label": "Statistics (only verified numbers)",
          "type": "list",
          "fields": [
            {
              "key": "label",
              "label": "Label",
              "type": "text"
            },
            {
              "key": "value",
              "label": "Value",
              "type": "number"
            }
          ],
          "itemLabel": "label"
        },
        {
          "key": "showNextSession",
          "label": "Show \"Next session\" card (from live Featured Programs)",
          "type": "toggle"
        }
      ],
      "seed": {
        "headline": "Build real Java full-stack projects. Get certified.",
        "subtitle": "",
        "description": "Learn Java, Spring Boot, databases and React by building a working application, step by step. Live build days with working instructors, self-paced lessons in between. Beginner friendly.",
        "bgImage": "",
        "video": "",
        "primaryText": "Reserve my seat",
        "primaryLink": "",
        "secondaryText": "See the roadmap",
        "secondaryLink": "#wk-roadmap",
        "stats": [],
        "showNextSession": true
      }
    },
    {
      "id": "cinematic",
      "name": "Cinematic journey",
      "group": "Visual & Learning",
      "desc": "Horizontal cinematic cards per roadmap day.",
      "fields": [
        {
          "key": "items",
          "label": "Cards",
          "type": "list",
          "fields": [
            {
              "key": "day",
              "label": "Day label",
              "type": "text"
            },
            {
              "key": "image",
              "label": "Image",
              "type": "image"
            },
            {
              "key": "alt",
              "label": "Alt text",
              "type": "text"
            },
            {
              "key": "caption",
              "label": "Caption",
              "type": "text"
            }
          ],
          "itemLabel": "day"
        }
      ],
      "seed": {
        "items": []
      }
    },
    {
      "id": "featuredIn",
      "name": "Featured in",
      "group": "Visual & Learning",
      "desc": "Media / partner logos. Shown only when verified logos exist.",
      "fields": [
        {
          "key": "items",
          "label": "Logos (verified only)",
          "type": "list",
          "fields": [
            {
              "key": "name",
              "label": "Name",
              "type": "text"
            },
            {
              "key": "logo",
              "label": "Logo",
              "type": "image"
            },
            {
              "key": "link",
              "label": "Article link",
              "type": "url"
            }
          ],
          "itemLabel": "name"
        }
      ],
      "seed": {
        "items": []
      }
    },
    {
      "id": "whyNow",
      "name": "Why now",
      "group": "Visual & Learning",
      "desc": "Statistics with a cited source. Never invent numbers.",
      "fields": [
        {
          "key": "source",
          "label": "Source (required for public display)",
          "type": "text"
        },
        {
          "key": "items",
          "label": "Statistics",
          "type": "list",
          "fields": [
            {
              "key": "value",
              "label": "Value, e.g. 42%",
              "type": "text"
            },
            {
              "key": "label",
              "label": "Description",
              "type": "text"
            }
          ],
          "itemLabel": "label"
        }
      ],
      "seed": {
        "source": "",
        "items": []
      }
    },
    {
      "id": "tools",
      "name": "Tools",
      "group": "Visual & Learning",
      "desc": "Tool logos marquee.",
      "fields": [
        {
          "key": "items",
          "label": "Tools",
          "type": "list",
          "fields": [
            {
              "key": "name",
              "label": "Tool name",
              "type": "text"
            },
            {
              "key": "logo",
              "label": "Logo",
              "type": "image"
            },
            {
              "key": "desc",
              "label": "Short description",
              "type": "text"
            }
          ],
          "itemLabel": "name"
        }
      ],
      "seed": {
        "items": [
          {
            "name": "Claude",
            "logo": "",
            "desc": ""
          },
          {
            "name": "Make",
            "logo": "",
            "desc": ""
          },
          {
            "name": "Magnific AI",
            "logo": "",
            "desc": ""
          },
          {
            "name": "Runway",
            "logo": "",
            "desc": ""
          },
          {
            "name": "Luma AI",
            "logo": "",
            "desc": ""
          },
          {
            "name": "Topaz Labs",
            "logo": "",
            "desc": ""
          },
          {
            "name": "DaVinci Resolve",
            "logo": "",
            "desc": ""
          },
          {
            "name": "Midjourney",
            "logo": "",
            "desc": ""
          },
          {
            "name": "Perplexity",
            "logo": "",
            "desc": ""
          }
        ]
      }
    },
    {
      "id": "experience",
      "name": "Experience ILM ORA",
      "group": "Visual & Learning",
      "desc": "Video preview cards and video modal.",
      "fields": [
        {
          "key": "items",
          "label": "Videos",
          "type": "list",
          "fields": [
            {
              "key": "title",
              "label": "Title",
              "type": "text"
            },
            {
              "key": "text",
              "label": "Text",
              "type": "textarea"
            },
            {
              "key": "poster",
              "label": "Poster image",
              "type": "image"
            },
            {
              "key": "youtube",
              "label": "YouTube ID",
              "type": "text"
            },
            {
              "key": "src",
              "label": "mp4 URL",
              "type": "video"
            },
            {
              "key": "illustrative",
              "label": "Mark as illustrative sample",
              "type": "toggle",
              "default": true
            }
          ],
          "itemLabel": "title"
        }
      ],
      "seed": {
        "items": [
          {
            "title": "The learning environment",
            "text": "A look at the kind of collaborative room where hands-on sessions take place.",
            "poster": "",
            "youtube": "",
            "src": "",
            "illustrative": true
          },
          {
            "title": "Instructor at work",
            "text": "An instructor at a laptop, the way live build sessions are guided.",
            "poster": "",
            "youtube": "",
            "src": "",
            "illustrative": true
          },
          {
            "title": "A training session",
            "text": "A presentation-style training session with a group of learners.",
            "poster": "",
            "youtube": "",
            "src": "",
            "illustrative": true
          }
        ]
      }
    },
    {
      "id": "journey",
      "name": "Learning journey (6 steps)",
      "group": "Learning Journey & Roadmap",
      "desc": "Explore > Select > Learn > Build > Assess > Certificate.",
      "fields": [
        {
          "key": "items",
          "label": "Steps",
          "type": "list",
          "fields": [
            {
              "key": "icon",
              "label": "Icon",
              "type": "select",
              "options": [
                "compass",
                "select",
                "present",
                "code",
                "assess",
                "award",
                "book",
                "users",
                "video",
                "message",
                "file",
                "bell",
                "building",
                "sparkles"
              ]
            },
            {
              "key": "title",
              "label": "Title",
              "type": "text"
            },
            {
              "key": "desc",
              "label": "Description",
              "type": "textarea"
            },
            {
              "key": "image",
              "label": "Image",
              "type": "image"
            },
            {
              "key": "alt",
              "label": "Alt text",
              "type": "text"
            }
          ],
          "itemLabel": "title"
        }
      ],
      "seed": {
        "items": [
          {
            "icon": "compass",
            "title": "Explore workshops",
            "desc": "Search by topic, level, price or date. Every workshop shows its instructor, format, duration and seats left before you decide.",
            "image": "",
            "alt": "Learners together at an ILM ORA workshop"
          },
          {
            "icon": "select",
            "title": "Select your workshop",
            "desc": "Open the details page to read the agenda, outcomes and prerequisites, then register in about a minute.",
            "image": "",
            "alt": "ILM ORA corporate training workshop in a classroom"
          },
          {
            "icon": "present",
            "title": "Learn from experts",
            "desc": "Join the live session with your instructor and ask questions in real time, or watch the recording whenever it suits you.",
            "image": "",
            "alt": "Mentor guiding a learner"
          },
          {
            "icon": "code",
            "title": "Build practical projects",
            "desc": "Apply every idea to a real task during the session and leave with working output you can show.",
            "image": "",
            "alt": "Learner coding during a focused workshop"
          },
          {
            "icon": "assess",
            "title": "Complete assessment",
            "desc": "Finish the session or modules and your instructor confirms completion.",
            "image": "",
            "alt": "ILM ORA workshop instructor"
          },
          {
            "icon": "award",
            "title": "Earn your certificate",
            "desc": "Verified completions receive an ILM ORA certificate with a unique ID and QR verification.",
            "image": "",
            "alt": "Learners receiving certificates"
          }
        ]
      }
    },
    {
      "id": "roadmap",
      "name": "Pain points & roadmap",
      "group": "Learning Journey & Roadmap",
      "desc": "Audience pain points and day-wise roadmap, Day 0 to Bonus.",
      "fields": [
        {
          "key": "painPoints",
          "label": "Audience pain points",
          "type": "list",
          "fields": [
            {
              "key": "icon",
              "label": "Icon",
              "type": "select",
              "options": [
                "compass",
                "select",
                "present",
                "code",
                "assess",
                "award",
                "book",
                "users",
                "video",
                "message",
                "file",
                "bell",
                "building",
                "sparkles"
              ]
            },
            {
              "key": "title",
              "label": "Title",
              "type": "text"
            },
            {
              "key": "desc",
              "label": "Description",
              "type": "textarea"
            }
          ],
          "itemLabel": "title"
        },
        {
          "key": "stages",
          "label": "Roadmap stages",
          "type": "list",
          "fields": [
            {
              "key": "day",
              "label": "Day label (DAY 0 ... BONUS)",
              "type": "text"
            },
            {
              "key": "when",
              "label": "When (weekday)",
              "type": "text"
            },
            {
              "key": "live",
              "label": "Live session",
              "type": "toggle"
            },
            {
              "key": "time",
              "label": "Time / duration",
              "type": "text"
            },
            {
              "key": "title",
              "label": "Title / objective",
              "type": "text"
            },
            {
              "key": "desc",
              "label": "Learning description",
              "type": "textarea"
            },
            {
              "key": "image",
              "label": "Journey image",
              "type": "image"
            },
            {
              "key": "brk",
              "label": "Break / catch-up day",
              "type": "toggle"
            },
            {
              "key": "projects",
              "label": "Projects & deliverables",
              "type": "list",
              "fields": [
                {
                  "key": "title",
                  "label": "Deliverable",
                  "type": "text"
                },
                {
                  "key": "desc",
                  "label": "Description",
                  "type": "text"
                }
              ],
              "itemLabel": "title"
            },
            {
              "key": "resources",
              "label": "Learning resources",
              "type": "list",
              "fields": [
                {
                  "key": "title",
                  "label": "Resource",
                  "type": "text"
                },
                {
                  "key": "link",
                  "label": "Link",
                  "type": "url"
                }
              ],
              "itemLabel": "title"
            }
          ],
          "itemLabel": "day"
        },
        {
          "key": "included",
          "label": "What is included",
          "type": "list",
          "fields": [
            {
              "key": "text",
              "label": "Item",
              "type": "text"
            }
          ],
          "itemLabel": "text"
        }
      ],
      "seed": {
        "painPoints": [
          {
            "icon": "code",
            "title": "Learn Java but never build",
            "desc": "You know the syntax, but your portfolio has no complete working project."
          },
          {
            "icon": "book",
            "title": "Theory without practice",
            "desc": "You remember OOP and collections, but cannot build a real backend or API."
          },
          {
            "icon": "compass",
            "title": "No clear full-stack roadmap",
            "desc": "Not sure in what order to learn Spring Boot, databases and frontend after Java."
          },
          {
            "icon": "users",
            "title": "No mentor to ask",
            "desc": "You get stuck on errors and there is nobody to answer."
          },
          {
            "icon": "award",
            "title": "Nothing to show recruiters",
            "desc": "You have skills, but no GitHub project or verified certificate."
          }
        ],
        "stages": [
          {
            "day": "DAY 0",
            "when": "Friday",
            "live": true,
            "time": "7PM to 9PM",
            "title": "Onboarding: set up your Java environment",
            "desc": "JDK, IDE and Git setup, the full-stack roadmap and your cohort. Ready to code from Day 1.",
            "image": "",
            "brk": false,
            "projects": [],
            "resources": []
          },
          {
            "day": "DAY 1",
            "when": "Saturday",
            "live": true,
            "time": "10AM to 7PM",
            "title": "Core Java and OOP, with your first project",
            "desc": "Classes, objects, collections and clean code, applied to a real console application.",
            "image": "",
            "brk": false,
            "projects": [
              {
                "title": "Console app",
                "desc": "A working Java application"
              },
              {
                "title": "OOP design",
                "desc": "Classes that model a real problem"
              }
            ],
            "resources": []
          },
          {
            "day": "DAY 2",
            "when": "Sunday",
            "live": true,
            "time": "10AM to 7PM",
            "title": "Backend: Spring Boot, REST APIs and database",
            "desc": "Build an API, connect it to a database and test it like a professional.",
            "image": "",
            "brk": false,
            "projects": [
              {
                "title": "REST API",
                "desc": "Create, read, update and delete"
              },
              {
                "title": "Database schema",
                "desc": "Tables and relationships"
              }
            ],
            "resources": []
          },
          {
            "day": "DAY 3",
            "when": "Monday",
            "live": false,
            "time": "Self-paced",
            "title": "Data layer: JPA, validation and error handling",
            "desc": "Guided lessons to make your backend reliable and production-minded.",
            "image": "",
            "brk": false,
            "projects": [
              {
                "title": "Entity mapping",
                "desc": "Java objects to database rows"
              },
              {
                "title": "Validation and errors",
                "desc": "Clear API responses"
              }
            ],
            "resources": []
          },
          {
            "day": "DAY 4",
            "when": "Tuesday",
            "live": false,
            "time": "Self-paced",
            "title": "Frontend: connect a React UI to your API",
            "desc": "Build screens and call your own backend end to end.",
            "image": "",
            "brk": false,
            "projects": [
              {
                "title": "React screens",
                "desc": "List, form and detail pages"
              },
              {
                "title": "API integration",
                "desc": "UI talking to your Spring Boot backend"
              }
            ],
            "resources": []
          },
          {
            "day": "DAY 5",
            "when": "Break day",
            "live": false,
            "time": "Catch-up",
            "title": "Catch up with your cohort",
            "desc": "Share progress, compare notes and unblock yourself before the final stretch.",
            "image": "",
            "brk": true,
            "projects": [],
            "resources": []
          },
          {
            "day": "DAY 6",
            "when": "Thursday",
            "live": false,
            "time": "Self-paced",
            "title": "Capstone: build your full-stack application",
            "desc": "Plan and build the project you will present: backend, database and frontend together.",
            "image": "",
            "brk": false,
            "projects": [
              {
                "title": "Capstone app",
                "desc": "Your best end-to-end work"
              },
              {
                "title": "Demo walkthrough",
                "desc": "A short recorded demo"
              }
            ],
            "resources": []
          },
          {
            "day": "DAY 7",
            "when": "Friday",
            "live": false,
            "time": "Self-paced",
            "title": "Deploy and assessment",
            "desc": "Put your application online and get instructor review of your completed builds.",
            "image": "",
            "brk": false,
            "projects": [
              {
                "title": "Live deployment",
                "desc": "A link you can share"
              },
              {
                "title": "Assessment",
                "desc": "Instructor-verified completion"
              }
            ],
            "resources": []
          },
          {
            "day": "BONUS",
            "when": "Saturday",
            "live": true,
            "time": "Evening live",
            "title": "Showcase and interview readiness",
            "desc": "Present your capstone, polish your GitHub and resume, and practise common Java interview questions.",
            "image": "",
            "brk": false,
            "projects": [
              {
                "title": "GitHub and resume",
                "desc": "Recruiter-ready profile"
              },
              {
                "title": "Mock interview round",
                "desc": "Practice with feedback"
              }
            ],
            "resources": []
          }
        ],
        "included": [
          {
            "text": "Live sessions with working instructors"
          },
          {
            "text": "Build a real Java full-stack project, not just watch"
          },
          {
            "text": "Lifetime access to project files and templates"
          },
          {
            "text": "Private learner community"
          },
          {
            "text": "Instructor feedback and Q&A"
          },
          {
            "text": "Verified ILM ORA certificate with unique ID and QR"
          }
        ]
      }
    },
    {
      "id": "mentors",
      "name": "Mentors & instructors",
      "group": "Instructors & Mentors",
      "desc": "Mentor profiles shown on the Workshops page.",
      "fields": [
        {
          "key": "items",
          "label": "Mentors",
          "type": "list",
          "fields": [
            {
              "key": "name",
              "label": "Name",
              "type": "text"
            },
            {
              "key": "photo",
              "label": "Profile photo",
              "type": "image"
            },
            {
              "key": "role",
              "label": "Designation",
              "type": "text"
            },
            {
              "key": "org",
              "label": "Organization",
              "type": "text"
            },
            {
              "key": "bio",
              "label": "Biography",
              "type": "textarea"
            },
            {
              "key": "workshops",
              "label": "Associated workshops (Featured Programs)",
              "type": "programs"
            },
            {
              "key": "focus",
              "label": "Photo focus (CSS object-position)",
              "type": "text",
              "placeholder": "50% 20%"
            },
            {
              "key": "order",
              "label": "Display order",
              "type": "number"
            },
            {
              "key": "active",
              "label": "Active",
              "type": "toggle",
              "default": true
            }
          ],
          "itemLabel": "name",
          "sortKey": "order"
        }
      ],
      "seed": {
        "items": [
          {
            "name": "M. Shibli",
            "role": "Co-Founder",
            "org": "ILM ORA",
            "photo": "",
            "bio": "",
            "workshops": [],
            "focus": "50% 20%",
            "order": 1,
            "active": true
          },
          {
            "name": "Shareef",
            "role": "Workshop Trainer",
            "org": "ILM ORA",
            "photo": "",
            "bio": "",
            "workshops": [],
            "focus": "50% 25%",
            "order": 2,
            "active": true
          },
          {
            "name": "Raghib",
            "role": "Workshop Instructor",
            "org": "ILM ORA",
            "photo": "",
            "bio": "",
            "workshops": [],
            "focus": "50% 70%",
            "order": 3,
            "active": true
          },
          {
            "name": "Vishesh",
            "role": "Workshop Trainer",
            "org": "ILM ORA",
            "photo": "",
            "bio": "",
            "workshops": [],
            "focus": "50% 20%",
            "order": 4,
            "active": true
          },
          {
            "name": "Prachi Sharan",
            "role": "Workshop Coordinator",
            "org": "ILM ORA",
            "photo": "",
            "bio": "",
            "workshops": [],
            "focus": "50% 0%",
            "order": 5,
            "active": true
          },
          {
            "name": "Yash Kumar",
            "role": "Workshop Coordinator",
            "org": "ILM ORA",
            "photo": "",
            "bio": "",
            "workshops": [],
            "focus": "50% 0%",
            "order": 6,
            "active": true
          }
        ]
      }
    },
    {
      "id": "community",
      "name": "Community & gallery",
      "group": "Visual & Learning",
      "desc": "Learner community photo carousel.",
      "fields": [
        {
          "key": "heading",
          "label": "Heading",
          "type": "text"
        },
        {
          "key": "subtitle",
          "label": "Subtitle",
          "type": "text"
        },
        {
          "key": "items",
          "label": "Gallery",
          "type": "list",
          "fields": [
            {
              "key": "image",
              "label": "Photo",
              "type": "image"
            },
            {
              "key": "caption",
              "label": "Caption / alt",
              "type": "text"
            },
            {
              "key": "focus",
              "label": "Focus",
              "type": "text",
              "placeholder": "50% 40%"
            }
          ],
          "itemLabel": "caption"
        }
      ],
      "seed": {
        "heading": "Learner community and success stories",
        "subtitle": "Real moments from ILM ORA workshops.",
        "items": [
          {
            "image": "",
            "caption": "Java workshop celebration",
            "focus": "50% 40%"
          },
          {
            "image": "",
            "caption": "Focused coding session",
            "focus": "50% 40%"
          },
          {
            "image": "",
            "caption": "Corporate training workshop",
            "focus": "50% 40%"
          },
          {
            "image": "",
            "caption": "Workshop celebration",
            "focus": "50% 40%"
          },
          {
            "image": "",
            "caption": "Live Java workshop",
            "focus": "50% 40%"
          }
        ]
      }
    },
    {
      "id": "wallOfLove",
      "name": "Wall of love",
      "group": "Testimonials & Social Proof",
      "desc": "Text and video testimonials. Unverified items are labelled \"Sample\" publicly.",
      "fields": [
        {
          "key": "items",
          "label": "Testimonials",
          "type": "list",
          "fields": [
            {
              "key": "name",
              "label": "Learner name",
              "type": "text"
            },
            {
              "key": "role",
              "label": "Role",
              "type": "text"
            },
            {
              "key": "photo",
              "label": "Learner image",
              "type": "image"
            },
            {
              "key": "text",
              "label": "Feedback",
              "type": "textarea"
            },
            {
              "key": "rating",
              "label": "Rating (1-5)",
              "type": "number",
              "min": 1,
              "max": 5
            },
            {
              "key": "youtube",
              "label": "Video URL / YouTube ID",
              "type": "text"
            },
            {
              "key": "source",
              "label": "Review source",
              "type": "select",
              "options": [
                "linkedin",
                "x",
                "whatsapp",
                "google",
                "youtube",
                "other"
              ]
            },
            {
              "key": "date",
              "label": "Date, e.g. Nov 2026",
              "type": "text"
            },
            {
              "key": "verified",
              "label": "Verified real feedback (permission cleared)",
              "type": "toggle"
            },
            {
              "key": "featured",
              "label": "Featured",
              "type": "toggle"
            },
            {
              "key": "visible",
              "label": "Visible",
              "type": "toggle",
              "default": true
            }
          ],
          "itemLabel": "name"
        }
      ],
      "seed": {
        "items": [
          {
            "name": "Learner 1",
            "role": "ILM ORA learner",
            "photo": "",
            "text": "",
            "rating": 0,
            "youtube": "VQL78M8Y7iY",
            "source": "youtube",
            "date": "",
            "verified": true,
            "featured": true,
            "visible": true
          },
          {
            "name": "Learner 2",
            "role": "ILM ORA learner",
            "photo": "",
            "text": "",
            "rating": 0,
            "youtube": "R2fnssUvazU",
            "source": "youtube",
            "date": "",
            "verified": true,
            "featured": false,
            "visible": true
          },
          {
            "name": "Learner 3",
            "role": "ILM ORA learner",
            "photo": "",
            "text": "",
            "rating": 0,
            "youtube": "PlHKF8dKZXA",
            "source": "youtube",
            "date": "",
            "verified": true,
            "featured": false,
            "visible": true
          },
          {
            "name": "Sample learner A",
            "role": "Sample role",
            "photo": "",
            "text": "Sample text: the learner's real feedback will appear here.",
            "rating": 5,
            "youtube": "",
            "source": "linkedin",
            "date": "Nov 2026",
            "verified": false,
            "featured": false,
            "visible": true
          },
          {
            "name": "Sample learner B",
            "role": "Sample role",
            "photo": "",
            "text": "Sample text: learned a lot from the live build days.",
            "rating": 5,
            "youtube": "",
            "source": "x",
            "date": "Nov 2026",
            "verified": false,
            "featured": false,
            "visible": true
          }
        ]
      }
    },
    {
      "id": "corporate",
      "name": "Corporate training",
      "group": "Other Homepage Sections",
      "desc": "Corporate enquiry band.",
      "fields": [
        {
          "key": "heading",
          "label": "Heading",
          "type": "text"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "textarea"
        },
        {
          "key": "image",
          "label": "Image",
          "type": "image"
        },
        {
          "key": "ctaText",
          "label": "Primary button text",
          "type": "text"
        },
        {
          "key": "email",
          "label": "Enquiry email",
          "type": "text"
        },
        {
          "key": "secondaryText",
          "label": "Secondary button text",
          "type": "text"
        },
        {
          "key": "benefits",
          "label": "Benefits",
          "type": "list",
          "fields": [
            {
              "key": "text",
              "label": "Benefit",
              "type": "text"
            }
          ],
          "itemLabel": "text"
        }
      ],
      "seed": {
        "heading": "Corporate training for your team",
        "description": "Private batches, group pricing and custom workshops for companies and colleges, delivered live by ILM ORA instructors.",
        "image": "",
        "ctaText": "Talk to us",
        "email": "",
        "secondaryText": "Browse workshops",
        "benefits": []
      }
    },
    {
      "id": "workshops",
      "name": "Workshop collections",
      "group": "Workshop Content",
      "desc": "Where Featured Programs appear. Records are NOT duplicated: edit them in Featured Programs.",
      "fields": [
        {
          "key": "moreHeading",
          "label": "\"More workshops\" heading",
          "type": "text"
        },
        {
          "key": "moreSubtitle",
          "label": "\"More workshops\" subtitle",
          "type": "textarea"
        },
        {
          "key": "moreCount",
          "label": "Cards in \"More workshops\"",
          "type": "number"
        },
        {
          "key": "featuredMode",
          "label": "Featured workshops source",
          "type": "select",
          "options": [
            "auto (by popularity / order)",
            "manual (pick below)"
          ]
        },
        {
          "key": "featuredSlugs",
          "label": "Manual featured workshops",
          "type": "programs"
        },
        {
          "key": "hiddenSlugs",
          "label": "Hide these programs from the public page",
          "type": "programs"
        },
        {
          "key": "categoryOrder",
          "label": "Category order (listing pills)",
          "type": "tags"
        },
        {
          "key": "showUpcoming",
          "label": "Show Upcoming live workshops",
          "type": "toggle",
          "default": true
        },
        {
          "key": "showOnDemand",
          "label": "Show On-demand library",
          "type": "toggle",
          "default": true
        }
      ],
      "seed": {
        "moreHeading": "More workshops to explore",
        "moreSubtitle": "Short live and on-demand workshops across AI, development, design, business and more.",
        "moreCount": 3,
        "featuredMode": "auto (by popularity / order)",
        "featuredSlugs": [],
        "hiddenSlugs": [],
        "categoryOrder": [],
        "showUpcoming": true,
        "showOnDemand": true
      }
    },
    {
      "id": "certificate",
      "name": "Certificate showcase",
      "group": "Other Homepage Sections",
      "desc": "Sample certificate preview and notes.",
      "fields": [
        {
          "key": "heading",
          "label": "Heading",
          "type": "text"
        },
        {
          "key": "description",
          "label": "Description",
          "type": "textarea"
        },
        {
          "key": "image",
          "label": "Certificate image",
          "type": "image"
        },
        {
          "key": "note",
          "label": "Disclaimer note",
          "type": "textarea"
        },
        {
          "key": "bullets",
          "label": "Bullets",
          "type": "list",
          "fields": [
            {
              "key": "text",
              "label": "Text",
              "type": "text"
            }
          ],
          "itemLabel": "text"
        }
      ],
      "seed": {
        "heading": "",
        "description": "",
        "image": "",
        "note": "The certificate shown is a sample design. Real certificates are generated only from verified completion records.",
        "bullets": []
      }
    },
    {
      "id": "perks",
      "name": "Perks & benefits",
      "group": "Other Homepage Sections",
      "desc": "What you get.",
      "fields": [
        {
          "key": "items",
          "label": "Perks",
          "type": "list",
          "fields": [
            {
              "key": "icon",
              "label": "Icon",
              "type": "select",
              "options": [
                "compass",
                "select",
                "present",
                "code",
                "assess",
                "award",
                "book",
                "users",
                "video",
                "message",
                "file",
                "bell",
                "building",
                "sparkles"
              ]
            },
            {
              "key": "title",
              "label": "Title",
              "type": "text"
            },
            {
              "key": "desc",
              "label": "Description",
              "type": "textarea"
            }
          ],
          "itemLabel": "title"
        }
      ],
      "seed": {
        "items": [
          {
            "icon": "award",
            "title": "Certificate of completion",
            "desc": "Issued from verified completion records, with a unique ID."
          },
          {
            "icon": "video",
            "title": "Session recording",
            "desc": "Rewatch the workshop from your dashboard after you register."
          },
          {
            "icon": "message",
            "title": "Live Q&A with your instructor",
            "desc": "Ask your own questions during live sessions."
          },
          {
            "icon": "file",
            "title": "Templates and resources",
            "desc": "Download materials shared by the instructor."
          },
          {
            "icon": "bell",
            "title": "Reminders",
            "desc": "Get notified before your live session starts."
          },
          {
            "icon": "building",
            "title": "Group and corporate batches",
            "desc": "Bring your team or college to a private session."
          }
        ]
      }
    },
    {
      "id": "faq",
      "name": "FAQ",
      "group": "Other Homepage Sections",
      "desc": "Questions and answers (expand / collapse).",
      "fields": [
        {
          "key": "items",
          "label": "Questions",
          "type": "list",
          "fields": [
            {
              "key": "question",
              "label": "Question",
              "type": "text"
            },
            {
              "key": "answer",
              "label": "Answer",
              "type": "textarea"
            },
            {
              "key": "order",
              "label": "Display order",
              "type": "number"
            },
            {
              "key": "visible",
              "label": "Visible",
              "type": "toggle",
              "default": true
            }
          ],
          "itemLabel": "question",
          "sortKey": "order"
        }
      ],
      "seed": {
        "items": [
          {
            "question": "Are there any prerequisites?",
            "answer": "No formal prerequisites for beginner workshops. Each workshop lists its level and what to prepare on its page.",
            "order": 1,
            "visible": true
          },
          {
            "question": "When are the live sessions?",
            "answer": "Live sessions run on Day 0, Day 1 and Day 2, with a bonus live showcase at the end. Exact dates are shown for each cohort.",
            "order": 2,
            "visible": true
          },
          {
            "question": "What if I cannot attend a live session?",
            "answer": "The week is designed around a working schedule: lessons Monday to Friday are self-paced. Registered learners can watch recordings from My learning when the instructor publishes them.",
            "order": 3,
            "visible": true
          },
          {
            "question": "How much access do I get to instructors?",
            "answer": "Instructors are active during live sessions to answer questions and give feedback. They may not reply to every individual message.",
            "order": 4,
            "visible": true
          },
          {
            "question": "How much time do I need each week?",
            "answer": "About 8 hours on each live weekend day and 2 to 3 hours a day for self-paced lessons.",
            "order": 5,
            "visible": true
          },
          {
            "question": "What is included?",
            "answer": "Live sessions, projects, lifetime access to project files, the learner community and a verified certificate after completion.",
            "order": 6,
            "visible": true
          },
          {
            "question": "Will I get a certificate?",
            "answer": "Yes, after your completion is verified. Each certificate has a unique ID and QR code so anyone can check it.",
            "order": 7,
            "visible": true
          },
          {
            "question": "Can I get a refund?",
            "answer": "If the workshop is not for you, request a refund within 24 hours of the session start. See our refund policy.",
            "order": 8,
            "visible": true
          },
          {
            "question": "Can my team or college join together?",
            "answer": "Yes. Contact us for group pricing, private batches and custom workshops.",
            "order": 9,
            "visible": true
          }
        ]
      }
    },
    {
      "id": "midCta",
      "name": "Mid-page CTA",
      "group": "Other Homepage Sections",
      "desc": "Call-to-action band between sections.",
      "fields": [
        {
          "key": "heading",
          "label": "Heading",
          "type": "text"
        },
        {
          "key": "text",
          "label": "Supporting text",
          "type": "text"
        },
        {
          "key": "buttonText",
          "label": "Button text",
          "type": "text"
        },
        {
          "key": "link",
          "label": "Button link (empty = registration)",
          "type": "text"
        }
      ],
      "seed": {
        "heading": "Ready to build your first full-stack project?",
        "text": "Limited seats in every cohort.",
        "buttonText": "Reserve my seat",
        "link": ""
      }
    },
    {
      "id": "finalCta",
      "name": "Final CTA",
      "group": "Other Homepage Sections",
      "desc": "Closing banner with registration / explore / contact.",
      "fields": [
        {
          "key": "heading",
          "label": "Heading",
          "type": "text"
        },
        {
          "key": "text",
          "label": "Text",
          "type": "textarea"
        },
        {
          "key": "image",
          "label": "Background image",
          "type": "image"
        },
        {
          "key": "primaryText",
          "label": "Explore button text",
          "type": "text"
        },
        {
          "key": "secondaryText",
          "label": "Contact button text",
          "type": "text"
        },
        {
          "key": "email",
          "label": "Contact email",
          "type": "text"
        }
      ],
      "seed": {
        "heading": "Your next skill is one workshop away",
        "text": "Pick a session, register in about a minute and start building.",
        "image": "",
        "primaryText": "Explore workshops",
        "secondaryText": "Ask a question",
        "email": ""
      }
    },
    {
      "id": "sticky",
      "name": "Sticky reserve bar",
      "group": "Other Homepage Sections",
      "desc": "Bottom bar with price and register button.",
      "fields": [
        {
          "key": "price",
          "label": "Offer price (INR)",
          "type": "number"
        },
        {
          "key": "original",
          "label": "Original price (INR)",
          "type": "number"
        },
        {
          "key": "buttonText",
          "label": "Button text",
          "type": "text"
        }
      ],
      "seed": {
        "price": 199,
        "original": 9999,
        "buttonText": "Register Now"
      }
    }
  ],
  "groups": [
    "Homepage & Hero",
    "Visual & Learning",
    "Learning Journey & Roadmap",
    "Instructors & Mentors",
    "Testimonials & Social Proof",
    "Other Homepage Sections",
    "Workshop Content"
  ],
  "seoFields": [
    {
      "key": "title",
      "label": "Page title",
      "type": "text"
    },
    {
      "key": "description",
      "label": "Meta description",
      "type": "textarea"
    },
    {
      "key": "ogTitle",
      "label": "Open Graph title",
      "type": "text"
    },
    {
      "key": "ogDescription",
      "label": "Open Graph description",
      "type": "textarea"
    },
    {
      "key": "ogImage",
      "label": "Social sharing image",
      "type": "image"
    },
    {
      "key": "canonical",
      "label": "Canonical URL",
      "type": "url"
    },
    {
      "key": "keywords",
      "label": "Keywords",
      "type": "tags"
    },
    {
      "key": "structuredData",
      "label": "Structured data",
      "type": "select",
      "options": [
        "Course / Event (auto per workshop)",
        "Disabled"
      ]
    }
  ],
  "seo": {
    "title": "Workshops | ILM ORA",
    "description": "",
    "ogTitle": "",
    "ogDescription": "",
    "ogImage": "",
    "canonical": "",
    "keywords": [],
    "structuredData": "Course / Event (auto per workshop)"
  }
};

export const SECTIONS = CMS_SCHEMA.sections;
export const sectionById = (id) => SECTIONS.find((s) => s.id === id);
