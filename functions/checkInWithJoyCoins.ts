import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// Calls Hub validateJoyCoins to deduct Joy Coins at check-in
// Migrated from checkInWithPunchPass.ts (DEC-041, 2026-02-07)

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { memberId, memberEmail, memberPin, eventId, coinCost } = await req.json();

    if (!memberId || !memberEmail || !memberPin || !eventId || coinCost === undefined) {
      return Response.json({ 
        error: 'Missing required parameters',
        details: 'memberId, memberEmail, memberPin, eventId, and coinCost are required'
      }, { status: 400 });
    }

    const LOCAL_LANE_API_KEY = Deno.env.get('LOCAL_LANE_API_KEY');
    const SPOKE_ID = Deno.env.get('SPOKE_ID');

    if (!LOCAL_LANE_API_KEY || !SPOKE_ID) {
      return Response.json({ 
        error: 'Missing API configuration',
        details: 'Please configure LOCAL_LANE_API_KEY and SPOKE_ID secrets'
      }, { status: 500 });
    }

    // Get event details
    const event = await base44.asServiceRole.entities.Event.get(eventId);
    if (!event) {
      return Response.json({ error: 'Event not found' }, { status: 404 });
    }

    // Call Hub API to deduct Joy Coins
    const requestPayload = {
      action: 'deduct',
      user_email: memberEmail,
      pin: memberPin,
      event_id: eventId,
      event_title: event.title,
      event_date: event.start_date,
      location: event.location || 'Unknown',
      coin_cost: coinCost,
      checked_in_by: user.email
    };
    console.log('Calling Hub validateJoyCoins with:', requestPayload);

    let response;
    try {
      response = await fetch('https://locallane.app/functions/validateJoyCoins', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${LOCAL_LANE_API_KEY}`,
        },
        body: JSON.stringify(requestPayload),
      });
      console.log('Hub response status:', response.status);
    } catch (fetchError) {
      console.log('Fetch error:', fetchError.message);
      return Response.json({ 
        error: 'Failed to reach Hub API',
        details: fetchError.message
      }, { status: 500 });
    }

    let responseData;
    try {
      responseData = await response.json();
    } catch (parseError) {
      console.log('Failed to parse response:', parseError.message);
      const text = await response.text();
      console.log('Raw response text:', text);
      return Response.json({ 
        error: 'Invalid response from Hub API',
        details: text
      }, { status: 500 });
    }
    console.log('Hub response data:', responseData);

    if (!response.ok) {
      return Response.json({ 
        error: responseData.error || 'Check-in failed',
        details: responseData.details || 'Unknown error'
      }, { status: response.status });
    }

    const result = responseData;

    return Response.json({ 
      success: true,
      message: 'Check-in successful',
      member: result.member,
      newBalance: result.new_balance,
      transaction: result.transaction
    });

  } catch (error) {
    return Response.json({ 
      error: 'Internal server error',
      details: error.message 
    }, { status: 500 });
  }
});
