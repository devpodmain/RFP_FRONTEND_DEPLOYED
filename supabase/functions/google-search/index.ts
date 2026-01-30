import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify user authentication
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header provided");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user) throw new Error("User not authenticated");

    const { query, num = 10 } = await req.json();
    
    if (!query) {
      throw new Error("Search query is required");
    }

    const googleApiKey = Deno.env.get("GOOGLE_API_KEY");
    const searchEngineId = "YOUR_SEARCH_ENGINE_ID"; // This will need to be configured
    
    if (!googleApiKey) {
      throw new Error("Google API key not configured");
    }

    // Make secure API call to Google Custom Search
    const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${googleApiKey}&cx=${searchEngineId}&q=${encodeURIComponent(query)}&num=${num}`;
    
    const response = await fetch(searchUrl);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(`Google API error: ${data.error?.message || 'Unknown error'}`);
    }

    // Log the search for security monitoring
    console.log(`User ${user.id} performed search: ${query}`);

    return new Response(JSON.stringify({
      items: data.items || [],
      searchInformation: data.searchInformation || {}
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("Google search error:", error);
    return new Response(JSON.stringify({ 
      error: error.message || "Search failed" 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});