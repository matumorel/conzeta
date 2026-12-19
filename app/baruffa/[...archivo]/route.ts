import { serve, signIn } from '../acceso'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export { serve as GET, signIn as POST }
