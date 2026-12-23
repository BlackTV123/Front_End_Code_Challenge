import { ZxcvbnFactory } from '@zxcvbn-ts/core'
import { adjacencyGraphs, dictionary } from '@zxcvbn-ts/language-common'
import { passwordMax } from '../shared/auth.ts'

// Keep the dictionary and the strength check on the server. No external requests.
const estimator = new ZxcvbnFactory({ dictionary, graphs: adjacencyGraphs, maxLength: passwordMax })
const commonPasswords = new Set(dictionary['passwords-common'])

export function isWeakPassword(password) {
  return commonPasswords.has(password.toLowerCase()) || estimator.check(password).score < 2
}
