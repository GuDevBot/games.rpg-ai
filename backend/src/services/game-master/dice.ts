export function rollD20(modifier = 0, random: () => number = Math.random): number {
  const roll = Math.floor(random() * 20) + 1
  return Math.max(1, roll + modifier)
}
