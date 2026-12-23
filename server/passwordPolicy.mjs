import { ZxcvbnFactory } from '@zxcvbn-ts/core'
import { adjacencyGraphs, dictionary } from '@zxcvbn-ts/language-common'
import { passwordMax } from '../shared/auth.ts'

const minimumScore = 2
const commonPasswords = new Set(dictionary['passwords-common'])
const estimator = new ZxcvbnFactory({
  dictionary,
  graphs: adjacencyGraphs,
  maxLength: passwordMax,
})

export function isWeakPassword(password) {
  if (commonPasswords.has(password.toLowerCase())) return true

  const { score } = estimator.check(password)
  return score < minimumScore
}
