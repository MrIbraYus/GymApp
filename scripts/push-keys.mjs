// Prints a fresh VAPID key pair for Web Push. Run it yourself and keep the private key secret:
//   npm run push:keys
// PUBLIC  → VITE_VAPID_PUBLIC_KEY (frontend build) and the Edge Function secret VAPID_PUBLIC_KEY
// PRIVATE → ONLY the Edge Function secret VAPID_PRIVATE_KEY. Never commit it or put it in the frontend.
import { generateKeyPairSync } from 'node:crypto'

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const b64url = (s) => s.replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
const priv = privateKey.export({ format: 'jwk' }); const pub = publicKey.export({ format: 'jwk' })
const point = Buffer.concat([Buffer.from([4]), Buffer.from(pub.x, 'base64url'), Buffer.from(pub.y, 'base64url')])
console.log(`PUBLIC  (safe to share):  ${b64url(point.toString('base64'))}`)
console.log(`PRIVATE (keep secret):    ${priv.d}`)
