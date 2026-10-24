let nextId = 1

export function freshId(): number {
  const id = nextId
  nextId += 1
  return id
}

export function resetIds(): void {
  nextId = 1
}
