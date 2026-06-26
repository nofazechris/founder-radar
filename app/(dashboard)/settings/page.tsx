import { createClient } from '@/lib/supabase/server'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let { data: settings } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', user?.id)
    .single()

  if (!settings) {
    const { data: created } = await supabase.from('user_settings').insert({ user_id: user?.id }).select().single()
    settings = created
  }

  return <SettingsClient settings={settings} email={user?.email ?? ''} />
}
