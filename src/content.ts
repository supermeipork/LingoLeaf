import { Library } from './storage.ts'
import { startReader } from './reader.ts'

const ready = new Library(location.hostname).init().then(library => {
  // Some navigation libraries replace the entire <html> subtree.
  return startReader(document, library)
})
chrome.runtime.onMessage.addListener((request, _sender, reply) => {
  if (request?.type !== 'lingoleaf:status') return
  void ready.then(reader => reply({ ...reader.status(), host: location.hostname }))
  return true
})
