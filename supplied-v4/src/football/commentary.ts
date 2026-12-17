const LINES = {
  goal: [
    "GOAL! The net ripples!",
    "What a finish!",
    "Unstoppable strike!",
    "The keeper had no chance!",
    "A moment of brilliance!",
  ],
  save: [
    "Incredible save!",
    "The goalkeeper denies them!",
    "Fingertips! What a stop!",
  ],
  card: [
    "The referee reaches for a card.",
    "That was a cynical challenge.",
    "Yellow card shown.",
  ],
  tackle: ["Clean tackle!", "Wins the ball back!", "Strong in the challenge!"],
};

export function pickLine(type: keyof typeof LINES): string {
  const arr = LINES[type] || LINES.goal;
  return arr[Math.floor(Math.random() * arr.length)];
}
