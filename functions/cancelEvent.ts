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

    // Update event status to cancelled
    await base44.asServiceRole.entities.Event.update(eventId, {
      status: 'cancelled',
      sync_status: 'pending',
    });

    // Sync the cancellation to Local Lane Hub
    try {
      await base44.asServiceRole.functions.invoke('syncEventToLocalLane', {
        eventId: eventId,
        action: 'update',
      });
    } catch (error) {
      console.error('Failed to sync cancellation to Hub:', error);
      // Don't fail the whole operation if sync fails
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