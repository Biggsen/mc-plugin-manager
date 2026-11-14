/** Own serial, otherwise the old shared plugin number from before files were split. */
export function artifactVersionLabel(own: number | undefined, shared: number | undefined): string {
  const version =
    Number.isInteger(own) && (own as number) > 0
      ? own
      : Number.isInteger(shared) && (shared as number) > 0
        ? shared
        : undefined
  return version ? `v${version}` : 'not generated yet'
}
