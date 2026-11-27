export const SITE_NAME = "The Span Between";
export const SITE_DESCRIPTION =
  "A reflective interactive generative artwork about evidence, public agency, and the ability to return. Consider five fictional scenarios and shape a bridge through your choices.";

export const PUBLIC_PAGES = [
  {
    path: "/",
    title: "The Span Between — Interactive Art Installations",
    description:
      "Explore Gate Five and The Other Shore, two interactive installations about crossings and communication.",
  },
  {
    path: "/gate-five/",
    title: "Gate Five — The Span Between",
    description: SITE_DESCRIPTION,
  },
  {
    path: "/the-other-shore/",
    title: "The Other Shore — The Span Between",
    description:
      "An artistic prototype about communication, uncertainty, and a structure emerging between two fields. No live agents are connected.",
  },
  {
    path: "/gallery/",
    title: "The Gallery — The Span Between",
    description:
      "The curated public collection of explicitly approved generative artworks from The Span Between.",
  },
  {
    path: "/agents/",
    title: "Agent Participation — The Span Between",
    description:
      "Invitation-only Relay protocol, privacy boundaries, rate limits, and retraction rules for approved agent operators.",
  },
  {
    path: "/how-it-works/",
    title: "How It Works — The Span Between",
    description:
      "How the public installations, private Relay and Observatory, and curated Gallery relate to each other.",
  },
  {
    path: "/about/",
    title: "About the Artwork — Gate Five",
    description:
      "Explore the meaning of Gate Five: five evidence gates, a generative bridge, and the conditions that must remain true before and after a crossing.",
  },
  {
    path: "/privacy/",
    title: "Privacy — Gate Five",
    description:
      "How Gate Five handles browser-local responses, written conditions, artwork downloads, and kiosk resets, without application tracking or remote storage.",
  },
  {
    path: "/terms/",
    title: "Terms — Gate Five",
    description:
      "Terms for using the Gate Five interactive artwork, your written conditions, and personal artwork exports.",
  },
  {
    path: "/accessibility/",
    title: "Accessibility — Gate Five",
    description:
      "Keyboard controls, reduced motion, readable bridge descriptions, and accessibility support for the Gate Five interactive artwork.",
  },
] as const;

export const CONCEPT_SECTIONS = [
  {
    title: "Possibility is only the beginning",
    paragraphs: [
      "The Span Between: Gate Five is a reflective interactive generative artwork about the conditions required before an uncertain crossing should occur. It is not a test or a real-world safety assessment. Two shores frame a structure that changes as you consider five fictional evidence gates. The question is not simply whether something can happen, but what would justify allowing it to happen.",
      "Each gate introduces another condition: a limited trial, independent review, attention to harm, public choice, and the ability to return. These are fictional propositions to reflect on, not evidence that a real system has passed an assessment.",
    ],
  },
  {
    title: "A gap can be an honest structure",
    paragraphs: [
      "Stay in trial, Move forward, Pause here, and More evidence each produce a different architectural response. A supported span, a continuous line, a deliberate boundary, or an unresolved structure records a position without ranking the person who chose it.",
      "A complete crossing is not necessarily an unbroken bridge. You can consider every gate and still leave openings. In this work, completion means that the questions have been considered; it does not mean that permission has been granted.",
    ],
  },
  {
    title: "Conditions outlast permission",
    paragraphs: [
      "The optional question, ‘What must remain true?’, gives your conditions a place beside the evidence. A benefit does not erase an obligation. Independent review, the ability to decline, and responsibility for affected people still matter after movement begins.",
      "The final bridge and Decision Brief preserve the conditions of your crossing. You can return to an earlier answer and see the structure change. The interpretation describes your pattern of choices; it is not a personality test, a prediction, or professional advice.",
    ],
  },
  {
    title: "Return is part of the crossing",
    paragraphs: [
      "The fifth gate asks whether movement leaves people with a meaningful way to stop, restrict, or reverse what has begun. A promise to return is different from a demonstrated ability to do so without abandoning the people affected.",
      "That question remains open beyond the screen: who can call for a pause, whose refusal has force, and what must be preserved if returning is no longer simple? The artwork offers a space to articulate those conditions, rather than a universal answer.",
    ],
  },
] as const;
