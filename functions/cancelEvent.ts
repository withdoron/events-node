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

    // Get the event
    const event = await base44.asServiceRole.entities.Event.get(eventId);
    if (!event) {
      return Response.json({ error: 'Event not found' }, { status: 404 });
    }

    // Update event status to cancelled locally
    await base44.asServiceRole.entities.Event.update(eventId, {
      status: 'cancelled',
      sync_status: 'pending',
    });

    // Sync the cancellation to Local Lane Hub directly (not through syncEventToLocalLane)
    const LOCAL_LANE_API_KEY = Deno.env.get('LOCAL_LANE_API_KEY');
    const SPOKE_ID = Deno.env.get('SPOKE_ID');

    if (LOCAL_LANE_API_KEY && SPOKE_ID && event.sync_id) {
      try {
        const organizations = await base44.asServiceRole.entities.Organization.list();
        const organization = organizations[0];

        const response = await fetch('https://locallane.app/functions/updateEvent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${LOCAL_LANE_API_KEY}`,
          },
          body: JSON.stringify({
            spoke_id: SPOKE_ID,
            spoke_event_id: eventId,
            organization_name: organization?.name || 'Unknown',
            status: 'cancelled',
          }),
        });

        if (response.ok) {
          await base44.asServiceRole.entities.Event.update(eventId, {
            sync_status: 'synced',
            last_synced_at: new Date().toISOString(),
          });
        } else {
          const errorData = await response.text();
          await base44.asServiceRole.entities.Event.update(eventId, {
            sync_status: 'failed',
            sync_error: `Failed to sync cancellation: ${errorData}`,
          });
        }
      } catch (syncError) {
        console.error('Failed to sync cancellation to Hub:', syncError);
        await base44.asServiceRole.entities.Event.update(eventId, {
          sync_status: 'failed',
          sync_error: `Sync error: ${syncError.message}`,
        });
      }
    }

    return Response.json({
      success: true,
      message: 'Event cancelled successfully',
    });

  } catch (error) {
    return Response.json({ 
      error: 'Internal server error',
      details: error.message 
    }, { status: 500 });
  }
});