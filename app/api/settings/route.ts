import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (!data) {
    const { data: created } = await supabase.from('user_settings').insert({ user_id: user.id }).select().single()
    return NextResponse.json(created)
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({
    ...data,
    openai_api_key: data.openai_api_key ? '••••••••' + data.openai_api_key.slice(-4) : null,
    smartlead_api_key: data.smartlead_api_key ? '••••••••' + data.smartlead_api_key.slice(-4) : null,
    clay_webhook_secret: data.clay_webhook_secret ? '••••••••' + data.clay_webhook_secret.slice(-4) : null,
  })
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const sanitized = Object.fromEntries(Object.entries(body).filter(([, v]) => !String(v).startsWith('••••••••')))

  const { data, error } = await supabase
    .from('user_settings')
    .upsert({ ...sanitized, user_id: user.id, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
