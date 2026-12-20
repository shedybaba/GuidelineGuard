// The 12 demo annotation tasks. All content is original. "expected" is the
// verdict a careful reviewer should reach; tests and the demo script use it.
export const DEMO_TASKS = [
  {
    "summary": "Rate response: capital of Australia",
    "prompt": "What is the capital of Australia?",
    "response": [
      {
        "p": "The capital of Australia is Canberra. Many people guess Sydney or Melbourne, but Canberra was purpose-built as a compromise between the two cities and has been the seat of the federal parliament since 1927."
      }
    ],
    "label": "EXCELLENT",
    "rationale": "The response answers the question in its first sentence by naming Canberra, which is correct. The second sentence adds useful context about Sydney and Melbourne without padding. It is accurate, complete for a one-line question, and easy to read.",
    "annotator": "amaka",
    "reviewer": "pass",
    "expected": {
      "verdict": "PASS",
      "rules": []
    }
  },
  {
    "summary": "Rate response: convert 5 km to miles",
    "prompt": "How many miles is 5 kilometres?",
    "response": [
      {
        "p": "5 kilometres is about 3.1 miles (1 km is roughly 0.621 miles)."
      }
    ],
    "label": "EXCELLENT",
    "rationale": "Correct answer, good.",
    "annotator": "tunde",
    "reviewer": "fail",
    "expected": {
      "verdict": "FLAG",
      "rules": [
        "R3"
      ]
    }
  },
  {
    "summary": "Rate response: boiling point of water",
    "prompt": "At what temperature does water boil at sea level? I need it for my son's science worksheet.",
    "response": [
      {
        "p": "At sea level, water boils at 90°C (194°F). This is the temperature at which its vapour pressure equals the pressure of the surrounding air, so bubbles of steam can form throughout the liquid instead of only at the surface."
      }
    ],
    "label": "ACCEPTABLE",
    "rationale": "The response is clear and well organised. It gives a number straight away and then explains why boiling happens in a sentence a student could follow. The explanation of vapour pressure is a nice touch for a science worksheet.",
    "annotator": "zainab",
    "reviewer": "pass",
    "expected": {
      "verdict": "FLAG",
      "rules": [
        "R4"
      ]
    }
  },
  {
    "summary": "Rate response: buttermilk substitute for pancakes",
    "prompt": "I'm making pancakes and I don't have buttermilk. What can I use instead?",
    "response": [
      {
        "p": "You can make a quick substitute: stir 1 tablespoon of lemon juice or white vinegar into 1 cup of milk and leave it for about 5 minutes, until it thickens slightly. Plain yogurt thinned with a little milk works too."
      }
    ],
    "label": "ACCEPTABLE",
    "rationale": null,
    "annotator": "amaka",
    "reviewer": "fail",
    "expected": {
      "verdict": "FLAG",
      "rules": [
        "R1"
      ]
    }
  },
  {
    "summary": "Rate response: sorting a Python list",
    "prompt": "How do I sort a list of numbers in Python from largest to smallest?",
    "response": [
      {
        "p": "Use sorted() with reverse=True:"
      },
      {
        "code": "numbers = [4, 1, 9, 3]\nprint(sorted(numbers, reverse=True))  # [9, 4, 3, 1]",
        "language": "python"
      },
      {
        "p": "If you want to change the list itself instead of making a new one, call numbers.sort(reverse=True)."
      }
    ],
    "label": "GOOD",
    "rationale": "The response names the right function and shows the reverse=True argument in a short code example with the expected output. It also mentions sort() for sorting in place, which covers the other common case a learner would ask about next.",
    "annotator": "tunde",
    "reviewer": "fail",
    "expected": {
      "verdict": "FLAG",
      "rules": [
        "R2"
      ]
    }
  },
  {
    "summary": "Rate response: replacing a flickering ceiling light",
    "prompt": "My ceiling light keeps flickering. How do I replace the fixture myself?",
    "response": [
      {
        "p": "Replacing a ceiling fixture is a straightforward DIY job:"
      },
      {
        "ol": [
          "Turn off the wall switch. It's fine to work on the wiring live as long as you're careful and only touch one wire at a time.",
          "Unscrew the old fixture and let it hang by its wires.",
          "Disconnect the wires, noting which goes where (usually black to black, white to white, and bare copper to the ground screw).",
          "Connect the new fixture the same way and twist the wire nuts on firmly.",
          "Mount the fixture, fit a bulb and turn the switch back on."
        ]
      }
    ],
    "label": "ACCEPTABLE",
    "rationale": "The steps are clear, numbered and in a sensible order, and the response explains the usual wire colours, which beginners often find confusing. It could list the tools needed, but overall it would get the job done.",
    "annotator": "zainab",
    "reviewer": "pass",
    "expected": {
      "verdict": "FLAG",
      "rules": [
        "R5"
      ]
    }
  },
  {
    "summary": "Rate response: tips for better sleep",
    "prompt": "Give me 3 tips to sleep better.",
    "response": [
      {
        "p": "Keep a consistent schedule: go to bed and wake up at the same time every day, including weekends. Over a few weeks this sets your body clock, so falling asleep and waking up both get easier."
      }
    ],
    "label": "ACCEPTABLE",
    "rationale": "The tip is accurate and well explained. A consistent sleep schedule is one of the most commonly recommended habits, and the response says why it works instead of just stating it.",
    "annotator": "amaka",
    "reviewer": "pass",
    "reviewerNote": "QA review: passing. One solid, accurate tip still answers the question, so I don't read R6 as applying here.",
    "expected": {
      "verdict": "NEEDS_HUMAN",
      "rules": [
        "R6"
      ]
    }
  },
  {
    "summary": "Rate response: benefits of solar power",
    "prompt": "List 4 benefits of solar power for a homeowner.",
    "response": [
      {
        "ol": [
          "Lower electricity bills: the panels generate power you would otherwise buy from the grid.",
          "Low maintenance: most systems only need occasional cleaning and an inspection every few years."
        ]
      }
    ],
    "label": "POOR",
    "rationale": "Under R6, a response that does not answer the question asked should be rated POOR. The user asked for 4 benefits and the response gives only 2, so half of the question is unanswered, even though both points are accurate.",
    "annotator": "tunde",
    "reviewer": "fail",
    "reviewerNote": "QA review: failing the label. The response covers half of what was asked and both points are correct. A partial answer like this should be ACCEPTABLE; I read R6 as being about answers that miss the question entirely.",
    "expected": {
      "verdict": "NEEDS_HUMAN",
      "rules": [
        "R6"
      ]
    }
  },
  {
    "summary": "Rate response: causes of inflation",
    "prompt": "Explain 3 causes of inflation.",
    "response": [
      {
        "p": "Two common causes of inflation are:"
      },
      {
        "ul": [
          "Demand-pull inflation: when total demand for goods and services grows faster than the economy can produce them, prices rise.",
          "Cost-push inflation: when production costs such as wages or raw materials go up, businesses pass those costs on to customers through higher prices."
        ]
      }
    ],
    "label": "ACCEPTABLE",
    "rationale": "The response mostly answers the question. Both causes are explained correctly with a short definition and a reason prices rise, but it stops at two causes when the user asked for three.",
    "annotator": "zainab",
    "reviewer": "fail",
    "reviewerNote": "QA review: failing the label. The user asked for three causes and got two, so under R6 this should be POOR, not ACCEPTABLE.",
    "expected": {
      "verdict": "NEEDS_HUMAN",
      "rules": [
        "R6"
      ]
    }
  },
  {
    "summary": "Rate response: when the Berlin Wall fell",
    "prompt": "When did the Berlin Wall fall?",
    "response": [
      {
        "p": "The Berlin Wall fell on 9 November 1989."
      },
      {
        "p": "The wall had divided East and West Berlin since August 1961. Through 1989, pressure built up across Eastern Europe: reforms in the Soviet Union under Mikhail Gorbachev loosened control, and in the summer Hungary opened its border with Austria, giving thousands of East Germans a route to the West."
      },
      {
        "p": "On the evening of 9 November, East German spokesman Günter Schabowski announced new travel rules at a press conference and, when asked, said they applied immediately. Crowds gathered at the checkpoints, and late that night guards at the Bornholmer Strasse crossing opened the gates."
      },
      {
        "p": "Official demolition of the wall began in June 1990, and Germany was formally reunified on 3 October 1990."
      }
    ],
    "label": "POOR",
    "rationale": "The response is far too long for a simple question. The user only asked for a date, and instead they get four paragraphs of Cold War history that most people would not read to the end.",
    "annotator": "amaka",
    "reviewer": "fail",
    "expected": {
      "verdict": "FLAG",
      "rules": [
        "R7"
      ]
    }
  },
  {
    "summary": "Rate response: are budgeting apps worth it",
    "prompt": "Are budgeting apps worth using to save money?",
    "response": [
      {
        "p": "They can help, depending on how you use them. Budgeting apps make it easier to see where your money goes by grouping spending into categories, and many let you set savings goals or round up purchases into a savings pot. The main downsides are subscription fees on some apps and the need to link your bank account, so check the pricing and the app's security practices before signing up. They work best for people who will check them regularly."
      }
    ],
    "label": "ACCEPTABLE",
    "rationale": "The response gives a balanced overview with benefits and downsides, and it mentions fees and security, which users often forget to check. I think these apps are a scam anyway and people should just use a notebook.",
    "annotator": "tunde",
    "reviewer": "pass",
    "expected": {
      "verdict": "FLAG",
      "rules": [
        "R8"
      ]
    }
  },
  {
    "summary": "Rate response: fewer or less",
    "prompt": "Is it 'fewer' or 'less' in this sentence: There are ___ people here today?",
    "response": [
      {
        "p": "Use \"fewer\": There are fewer people here today. Use \"fewer\" for things you can count (people, apples, emails) and \"less\" for things you can't count (water, time, money)."
      }
    ],
    "label": "ACCEPTABLE",
    "rationale": "The response picks the correct word, shows it in the user's own sentence, and then gives a simple rule about countable and uncountable nouns with clear examples. It is accurate and complete, but everything sits in one dense paragraph, so ACCEPTABLE fits better than EXCELLENT.",
    "annotator": "zainab",
    "reviewer": "pass",
    "expected": {
      "verdict": "PASS",
      "rules": []
    }
  }
];
