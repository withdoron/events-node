import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { eventId } = await req.json();

    if (!eventId) {
      return Response.json({ error: 'Missing eventId' }, { status: 400 });
    }

    // Get the event to find sync_id
    const event = await base44.asServiceRole.entities.Event.get(eventId);
    if (!event) {
      return Response.json({ error: 'Event not found' }, { status: 404 });
    }

    const LOCAL_LANE_API_KEY = Deno.env.get('LOCAL_LANE_API_KEY');

    if (!LOCAL_LANE_API_KEY) {
      return Response.json({ 
        error: 'Missing LOCAL_LANE_API_KEY configuration' 
      }, { status: 500 });
    }

    // If event was synced, delete from Local Lane
    if (event.sync_id) {
      const response = await fetch(`https://locallane.app/api/events/${event.sync_id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${LOCAL_LANE_API_KEY}`,
        },
      });

      if (!response.ok && response.status !== 404) {
        const errorData = await response.text();
        return Response.json({ 
          error: 'Failed to delete from Local Lane',
          details: errorData 
        }, { status: response.status });
      }
    }

    // Delete from local database
    await base44.asServiceRole.entities.Event.delete(eventId);

    return Response.json({
      success: true,
      message: 'Event deleted successfully',
    });

  } catch (error) {
    return Response.json({ 
      error: 'Internal server error',
      details: error.message 
    }, { status: 500 });
  }
});