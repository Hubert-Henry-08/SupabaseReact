import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.8'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

Deno.serve(async (req) => {
  // 1. Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const authHeader = req.headers.get('Authorization')

    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization header wajib disertakan!' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // 2. Instantiate Supabase Client with the user's JWT token
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    })

    // 3. Retrieve user session data to verify token and get user ID
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Token tidak valid atau kedaluwarsa!' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const userId = user.id
    const url = new URL(req.url)
    const gameId = url.searchParams.get('id')

    // 4. GET Method (List user's games or single game)
    if (req.method === 'GET') {
      if (gameId) {
        // Query will respect RLS automatically
        const { data, error } = await supabase
          .from('games')
          .select('*')
          .eq('id', gameId)
          .single()

        if (error) throw error
        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      } else {
        // Query will respect RLS automatically
        const { data, error } = await supabase
          .from('games')
          .select('*')
          .order('created_at', { ascending: false })

        if (error) throw error
        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
    }

    // 5. POST Method (Add new game for the user)
    if (req.method === 'POST') {
      const body = await req.json()
      const { data, error } = await supabase
        .from('games')
        .insert({
          user_id: userId, // Assign to the logged-in user
          title: body.title,
          genre: body.genre,
          platform: body.platform,
          cover_url: body.cover_url,
          rating: body.rating,
          status: body.status,
          notes: body.notes,
        })
        .select()
        .single()

      if (error) throw error
      return new Response(JSON.stringify(data), {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // 6. PUT Method (Edit user's game)
    if (req.method === 'PUT') {
      if (!gameId) {
        return new Response(
          JSON.stringify({ error: 'Query parameter ?id= wajib diisi untuk mengubah data!' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const body = await req.json()
      const { data, error } = await supabase
        .from('games')
        .update({
          title: body.title,
          genre: body.genre,
          platform: body.platform,
          cover_url: body.cover_url,
          rating: body.rating,
          status: body.status,
          notes: body.notes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', gameId)
        .select()
        .single()

      if (error) throw error
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // 7. DELETE Method (Delete user's game)
    if (req.method === 'DELETE') {
      if (!gameId) {
        return new Response(
          JSON.stringify({ error: 'Query parameter ?id= wajib diisi untuk menghapus data!' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const { data, error } = await supabase
        .from('games')
        .delete()
        .eq('id', gameId)
        .select()
        .single()

      if (error) throw error
      return new Response(JSON.stringify({ message: 'Game berhasil dihapus', data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Invalid Method fallback
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || 'Server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
