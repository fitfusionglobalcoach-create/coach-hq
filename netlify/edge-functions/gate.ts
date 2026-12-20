import type { Config } from '@netlify/edge-functions'
import { gate } from '../gate/gate.ts'

export default async (request: Request) => gate(request, Netlify.env.get('HQ_PASSWORD'))

export const config: Config = { path: '/*', onError: 'fail' }
