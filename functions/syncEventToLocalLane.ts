import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { eventId, action } = await req.json();

    if (!eventId || !action) {
      return Response.json({ error: 'Missing eventId or action' }, { status: 400 });
    }

    // Get the event
    const event = await base44.asServiceRole.entities.Event.get(eventId);
    if (!event) {
      return Response.json({ error: 'Event not found' }, { status: 404 });
    }

    // Get organization details
    const organizations = await base44.asServiceRole.entities.Organization.list();
    const organization = organizations[0];

    const LOCAL_LANE_API_KEY = Deno.env.get('LOCAL_LANE_API_KEY');
    const SPOKE_ID = Deno.env.get('SPOKE_ID');

    if (!LOCAL_LANE_API_KEY || !SPOKE_ID) {
      await base44.asServiceRole.entities.Event.update(eventId, {
        sync_status: 'failed',
        sync_error: 'Missing LOCAL_LANE_API_KEY or SPOKE_ID configuration',
      });
      return Response.json({ 
        error: 'Missing API configuration',
        details: 'Please configure LOCAL_LANE_API_KEY and SPOKE_ID secrets'
      }, { status: 500 });
    }

    // Prepare event data for Local Lane
    const eventData = {
      spoke_id: SPOKE_ID,
      organization_name: organization?.name || 'Unknown',
      title: event.title,
      description: event.description,
      start_date: event.start_date,
      end_date: event.end_date,
      location: event.location,
      images: event.images || [],
      is_free: event.is_free,
      price: event.price,
      event_types: event.event_types || [],
      networks: event.networks || [],
      age_info: event.age_info,
      capacity: event.capacity,
      punch_pass_eligible: event.punch_pass_eligible || false,
      additional_notes: event.additional_notes,
      spoke_event_id: eventId,
    };

    let response;
    let localLaneEventId = event.sync_id;

    if (action === 'create' || !localLaneEventId) {
      // Create new event on Local Lane
      response = await fetch('https://preview--local-connect-c9b011d3.base44.app/functions/receiveEvent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${LOCAL_LANE_API_KEY}`,
        },
        body: JSON.stringify(eventData),
      });
    } else if (action === 'update') {
      // Update existing event on Local Lane
      response = await fetch('https://preview--local-connect-c9b011d3.base44.app/functions/updateEvent', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${LOCAL_LANE_API_KEY}`,
        },
        body: JSON.stringify(eventData),
      });
    }

    if (!response.ok) {
      const errorData = await response.text();
      await base44.asServiceRole.entities.Event.update(eventId, {
        sync_status: 'failed',
        sync_error: `Local Lane API error: ${response.status} - ${errorData}`,
      });
      return Response.json({ 
        error: 'Sync failed',
        details: errorData 
      }, { status: response.status });
    }

    const result = await response.json();

    // Update local event with sync info
    await base44.asServiceRole.entities.Event.update(eventId, {
      sync_status: 'synced',
      sync_id: result.id || localLaneEventId,
      last_synced_at: new Date().toISOString(),
      sync_error: null,
      local_lane_url: result.url || `https://locallane.app/events/${result.id}`,
    });

    return Response.json({
      success: true,
      message: 'Event synced successfully',
      local_lane_event_id: result.id,
      url: result.url,
    });

  } catch (error) {
    return Response.json({ 
      error: 'Internal server error',
      details: error.message 
    }, { status: 500 });
  }
});