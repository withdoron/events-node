import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { query } = await req.json();

    if (!query) {
      return Response.json({ error: 'Query parameter required' }, { status: 400 });
    }

    const LOCAL_LANE_API_KEY = Deno.env.get('LOCAL_LANE_API_KEY');
    const SPOKE_ID = Deno.env.get('SPOKE_ID');

    if (!LOCAL_LANE_API_KEY || !SPOKE_ID) {
      return Response.json({ 
        error: 'Missing API configuration',
        details: 'Please configure LOCAL_LANE_API_KEY and SPOKE_ID secrets'
      }, { status: 500 });
    }

    // Debug logging
    console.log('Calling Hub API with:', {
      spoke_id: SPOKE_ID,
      api_key_prefix: LOCAL_LANE_API_KEY.substring(0, 10) + '...',
      query
    });

    // Call Hub API to search for members
    const response = await fetch('https://locallane.app/functions/searchHubMember', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-spoke-api-key': LOCAL_LANE_API_KEY,
      },
      body: JSON.stringify({ 
        query,
        spoke_id: SPOKE_ID 
      }),
    });
    
    console.log('Hub API response status:', response.status);

    if (!response.ok) {
      const errorData = await response.text();
      return Response.json({ 
        error: 'Hub API error',
        details: errorData 
      }, { status: response.status });
    }

    const members = await response.json();

    console.log('Hub members response:', members);

    return Response.json({ 
      success: true,
      members: Array.isArray(members) ? members : members.members || members.data || []
    });

  } catch (error) {
    return Response.json({ 
      error: 'Internal server error',
      details: error.message 
    }, { status: 500 });
  }
});