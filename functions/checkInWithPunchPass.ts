import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { memberId, memberPin, eventId, punchCost } = await req.json();

    if (!memberId || !memberPin || !eventId || !punchCost) {
      return Response.json({ 
        error: 'Missing required parameters',
        details: 'memberId, memberPin, eventId, and punchCost are required'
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

    // Call Hub API to validate PIN, check balance, and deduct punch
    console.log('Calling Hub validatePunchPass with:', {
      member_id: memberId,
      pin: memberPin,
      spoke_id: SPOKE_ID,
      event_id: eventId,
      event_title: event.title,
      punch_cost: punchCost,
    });

    const response = await fetch('https://locallane.app/functions/validatePunchPass', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LOCAL_LANE_API_KEY}`,
      },
      body: JSON.stringify({ 
        member_id: memberId,
        pin: memberPin,
        spoke_id: SPOKE_ID,
        event_id: eventId,
        event_title: event.title,
        punch_cost: punchCost,
      }),
    });

    console.log('Hub response status:', response.status);

    const responseData = await response.json();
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