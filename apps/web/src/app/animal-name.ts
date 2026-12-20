export function animalName(id: string): string {
  return id.charAt(0).toUpperCase() + id.slice(1);
}
