// What the tests of this folder take from the rest of the repository: the fake server, which stands for the hosted one.
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { repositoryRoot } from '../build.mjs'

/** @returns {Promise<any>} a module of the repository, by its path from the root */
export const fromRoot = (path) => import(pathToFileURL(join(repositoryRoot(), path)).href)

/** @returns {Promise<{ startFakeBackend: Function, readManifest: Function }>} */
export const fakeBackend = () => fromRoot('test/support/fake-backend/index.mjs')
export { build, repositoryRoot, settingsOf } from '../build.mjs'
