import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    // Verify webhook signature
    const signature = req.headers.get('x-locallane-signature');
    const SPOKE_WEBHOOK_SECRET = Deno.env.get('SPOKE_WEBHOOK_SECRET');

    if (!SPOKE_WEBHOOK_SECRET) {
      return Response.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    if (signature !== SPOKE_WEBHOOK_SECRET) {
      return Response.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }

    const base44 = createClientFromRequest(req);
    const payload = await req.json();

    const { event_type, event_id, spoke_event_id, rsvp_count, data } = payload;

    if (!event_type || !spoke_event_id) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Handle different webhook events
    switch (event_type) {
      case 'rsvp.created':
      case 'rsvp.cancelled':
      case 'rsvp.updated':
        // Update RSVP count
        await base44.asServiceRole.entities.Event.update(spoke_event_id, {
          rsvp_count: rsvp_count || 0,
        });
        break;

      case 'event.updated':
        // Optional: Handle when Local Lane admin updates event details
        // You can sync changes back or just log them
        break;

      case 'event.cancelled':
        // Mark event as cancelled
        await base44.asServiceRole.entities.Event.update(spoke_event_id, {
          status: 'cancelled',
        });
        break;

      default:
        console.log(`Unknown event type: ${event_type}`);
    }

    return Response.json({
      success: true,
      message: 'Webhook processed successfully',
    });

  } catch (error) {
    console.error('Webhook error:', error);
    return Response.json({ 
      error: 'Internal server error',
      details: error.message 
    }, { status: 500 });
  }
});