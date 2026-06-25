/**
 * Bundled VotingPlugin templates under assets/templates/VotingPlugin (see copy-templates.js).
 */
const path = require('path')
const { existsSync } = require('fs')

export function getVotingPluginBundledRoot(): string {
  const electron = require('electron')
  const isPackaged = electron.app.isPackaged
  const basePath = isPackaged ? electron.app.getAppPath() : path.join(__dirname, '..')
  const dir = isPackaged
    ? path.join(basePath, 'dist-electron', 'assets', 'templates', 'VotingPlugin')
    : path.join(basePath, 'assets', 'templates', 'VotingPlugin')
  if (!existsSync(dir)) {
    throw new Error(
      `Bundled VotingPlugin templates not found at: ${dir}. Run "npm run build:electron" to copy templates.`
    )
  }
  return dir
}

export function getVotingPluginConfigPath(): string {
  return path.join(getVotingPluginBundledRoot(), 'Config.yml')
}

export function getVoteSitesHeaderPath(): string {
  return path.join(getVotingPluginBundledRoot(), 'VoteSites.header.yml')
}

export function getVoteSitesFooterPath(): string {
  return path.join(getVotingPluginBundledRoot(), 'VoteSites.footer.yml')
}
