// Supabase Edge Function « space-login » (Deno).
// « Se connecter avec mon compte Space » : échange le code OAuth du site Space Academy
// (WordPress + WP OAuth Server), vérifie l'accès à un cours Sales (plugin
// integrations/wordpress/space-crm-access.php), puis renvoie un jeton de connexion à usage
// unique que le navigateur transforme en session (supabase.auth.verifyOtp).
//
// Secrets à définir dans Supabase (Edge Functions → Secrets) :
//   SPACE_URL, SPACE_CLIENT_ID, SPACE_CLIENT_SECRET
// SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement par Supabase.
// La clé service_role reste ici, côté serveur : jamais dans le front.

import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

type SpaceMe = {
  ID?: number | string
  user_email?: string
  first_name?: string
  display_name?: string
  space_sales_access?: boolean
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405)

  const spaceUrl = Deno.env.get('SPACE_URL')?.replace(/\/+$/, '')
  const clientId = Deno.env.get('SPACE_CLIENT_ID')
  const clientSecret = Deno.env.get('SPACE_CLIENT_SECRET')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!spaceUrl || !clientId || !clientSecret || !supabaseUrl || !serviceKey) {
    console.error('space-login: missing secrets')
    return reply({ error: 'unknown' })
  }

  let code: string | undefined
  let redirectUri: string | undefined
  try {
    const body = await req.json()
    code = typeof body.code === 'string' ? body.code : undefined
    redirectUri = typeof body.redirect_uri === 'string' ? body.redirect_uri : undefined
  } catch {
    // corps invalide
  }
  if (!code || !redirectUri) return reply({ error: 'missing_code' })

  // 1. Code → jeton d'accès Space. (`/?oauth=…` : le chemin `/oauth/…` est pris par un autre plugin.)
  const tokenRes = await fetch(`${spaceUrl}/?oauth=token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  })
  if (!tokenRes.ok) {
    console.error('space-login: token exchange failed', tokenRes.status, await tokenRes.text())
    return reply({ error: 'missing_code' })
  }
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string }
  if (!accessToken) return reply({ error: 'unknown' })

  // 2. Qui est connecté, et a-t-il accès à un cours Sales ?
  const meRes = await fetch(`${spaceUrl}/?oauth=me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!meRes.ok) {
    console.error('space-login: ?oauth=me failed', meRes.status)
    return reply({ error: 'unknown' })
  }
  const me = (await meRes.json()) as SpaceMe
  const spaceUserId = me.ID != null ? String(me.ID) : ''
  const email = me.user_email?.trim().toLowerCase()
  if (!spaceUserId || !email) return reply({ error: 'unknown' })
  if (me.space_sales_access !== true) return reply({ error: 'no_sales_access' })

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // 3. Crée le compte CRM à la première connexion (le trigger crée profil + étapes).
  const firstName = (me.first_name || me.display_name || '').trim()
  const { error: createError } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { first_name: firstName },
    app_metadata: { space_user_id: spaceUserId },
  })
  if (createError && createError.code !== 'email_exists') {
    console.error('space-login: createUser failed', createError)
    return reply({ error: 'unknown' })
  }

  // 4. Jeton de connexion à usage unique.
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  })
  if (linkError || !link?.properties?.hashed_token) {
    console.error('space-login: generateLink failed', linkError)
    return reply({ error: 'unknown' })
  }

  // Un compte créé avec email + mot de passe n'est pas ouvert par Space : l'email d'un compte
  // WordPress n'est pas forcément vérifié, on ne veut pas qu'il donne accès au compte d'un autre.
  if (String(link.user.app_metadata?.space_user_id ?? '') !== spaceUserId) {
    return reply({ error: 'email_account_exists' })
  }

  return reply({ token_hash: link.properties.hashed_token })
})
