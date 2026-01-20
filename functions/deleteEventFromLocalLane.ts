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

    // Delete from local database first
    await base44.asServiceRole.entities.Event.delete(eventId);

    // If event was synced, try to delete from Local Lane (but don't fail if this doesn't work)
    if (event.sync_id) {
      try {
        const response = await fetch('https://locallane.app/functions/deleteEvent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${LOCAL_LANE_API_KEY}`,
          },
          body: JSON.stringify({
            spoke_event_id: eventId,
          }),
        });

        if (!response.ok && response.status !== 404) {
          const errorData = await response.json().catch(() => ({}));
          console.error('Failed to delete from Local Lane Hub:', response.status, errorData);
        } else {
          console.log('Successfully deleted event from Local Lane Hub');
        }
      } catch (error) {
        console.error('Error deleting from Local Lane Hub:', error.message);
        // Don't fail the whole operation if Local Lane delete fails
      }
    }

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