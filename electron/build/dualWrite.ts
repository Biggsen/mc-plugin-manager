const fs = require('fs')
const path = require('path')

export interface TextDualWriteArgs {
  content: string
  flatName: string
  buildDir: string
  outDir: string
  propagate: boolean
  /** Path under `outDir` when `propagate` is true (e.g. `DiscordSRV/config.yml`). */
  propagatedRelativePath: string
}

export function writeTextDual(args: TextDualWriteArgs): void {
  const { content, flatName, buildDir, outDir, propagate, propagatedRelativePath } = args
  if (propagate) {
    const outPath = path.join(outDir, propagatedRelativePath)
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    fs.writeFileSync(outPath, content, 'utf-8')
  } else {
    fs.writeFileSync(path.join(outDir, flatName), content, 'utf-8')
  }
  fs.writeFileSync(path.join(buildDir, flatName), content, 'utf-8')
}

export interface CopyDualWriteArgs {
  srcPath: string
  flatName: string
  buildDir: string
  outDir: string
  propagate: boolean
  propagatedRelativePath: string
}

export function copyFileDual(args: CopyDualWriteArgs): void {
  const { srcPath, flatName, buildDir, outDir, propagate, propagatedRelativePath } = args
  if (propagate) {
    const outPath = path.join(outDir, propagatedRelativePath)
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    fs.copyFileSync(srcPath, outPath)
  } else {
    fs.copyFileSync(srcPath, path.join(outDir, flatName))
  }
  fs.copyFileSync(srcPath, path.join(buildDir, flatName))
}
