import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import IcpEditClient from './IcpEditClient'

export default async function IcpEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: icp } = await supabase
    .from('icp_profiles')
    .select('*')
    .eq('id', id)
    .eq('user_id', user?.id)
    .single()

  if (!icp) notFound()

  return <IcpEditClient icp={icp} />
}
