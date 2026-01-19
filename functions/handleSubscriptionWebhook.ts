import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Verify webhook signature (optional but recommended)
    const signature = req.headers.get('x-webhook-signature');
    const expectedSecret = Deno.env.get('WEBHOOK_SECRET');
    
    if (expectedSecret && signature !== expectedSecret) {
      return Response.json({ error: 'Invalid webhook signature' }, { status: 403 });
    }

    const payload = await req.json();
    const {
      spoke_id,
      tier,
      effective_date,
      expires_at,
      features_unlocked,
      network_membership,
      subscription_status
    } = payload;

    // Find organization by spoke_id
    const orgs = await base44.asServiceRole.entities.Organization.filter({ spoke_id });
    
    if (!orgs || orgs.length === 0) {
      return Response.json({ error: 'Organization not found' }, { status: 404 });
    }

    const org = orgs[0];

    // Update organization with new tier and features
    await base44.asServiceRole.entities.Organization.update(org.id, {
      subscription_tier: tier,
      subscription_status: subscription_status || 'active',
      renewal_date: expires_at,
      features_unlocked: features_unlocked || [],
      network_membership: network_membership || null,
    });

    // Return success with celebration message
    return Response.json({
      success: true,
      message: `🎉 Welcome to ${tier.charAt(0).toUpperCase() + tier.slice(1)} tier!`,
      organization_id: org.id,
      tier,
      features_unlocked,
      celebration: true,
    });

  } catch (error) {
    console.error('Webhook error:', error);
    return Response.json({ 
      error: error.message,
      details: 'Failed to process subscription webhook'
    }, { status: 500 });
  }
});