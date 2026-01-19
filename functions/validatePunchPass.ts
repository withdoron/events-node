import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// Simple hash function for 4-digit PIN (in production, use proper crypto)
async function hashPin(pin) {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const currentUser = await base44.auth.me();

    // Only admins can validate punch passes
    if (!currentUser || currentUser.role !== 'admin') {
      return Response.json({ 
        success: false, 
        message: 'Unauthorized: Admin access required' 
      }, { status: 403 });
    }

    const { user_id, pin, event_id, event_name } = await req.json();

    if (!user_id || !pin || !event_id) {
      return Response.json({ 
        success: false, 
        message: 'Missing required fields: user_id, pin, event_id' 
      }, { status: 400 });
    }

    // Validate PIN format
    if (!/^\d{4}$/.test(pin)) {
      return Response.json({ 
        success: false, 
        message: 'PIN must be exactly 4 digits' 
      }, { status: 400 });
    }

    // Fetch user data
    const users = await base44.asServiceRole.entities.User.filter({ id: user_id });
    if (!users || users.length === 0) {
      return Response.json({ 
        success: false, 
        message: 'User not found' 
      }, { status: 404 });
    }

    const user = users[0];

    // Check if user has set up a PIN
    if (!user.punch_pass_pin) {
      return Response.json({ 
        success: false, 
        message: 'User has not set up a Punch Pass PIN yet' 
      }, { status: 400 });
    }

    // Hash the provided PIN and compare
    const hashedPin = await hashPin(pin);
    if (hashedPin !== user.punch_pass_pin) {
      return Response.json({ 
        success: false, 
        message: 'Invalid PIN' 
      }, { status: 401 });
    }

    // PIN is correct - now we would call Local Lane Hub API
    // For now, return placeholder data until Hub API is available
    const LOCAL_LANE_API_KEY = Deno.env.get('LOCAL_LANE_API_KEY');
    
    // TODO: Once Hub API is available, make actual API call here:
    // const hubResponse = await fetch('https://hub.locallane.com/api/punch-pass/validate', {
    //   method: 'POST',
    //   headers: {
    //     'Authorization': `Bearer ${LOCAL_LANE_API_KEY}`,
    //     'Content-Type': 'application/json'
    //   },
    //   body: JSON.stringify({
    //     user_email: user.email,
    //     event_id: event_id,
    //     punches_to_deduct: 1
    //   })
    // });
    // const hubData = await hubResponse.json();

    // Placeholder response until Hub API exists
    const placeholderPunchData = {
      success: true,
      message: 'Check-in successful (placeholder - Hub API integration pending)',
      user_name: user.full_name,
      user_email: user.email,
      event_name: event_name,
      punches_remaining: 9, // Placeholder
      check_in_time: new Date().toISOString()
    };

    return Response.json(placeholderPunchData);

  } catch (error) {
    console.error('Punch pass validation error:', error);
    return Response.json({ 
      success: false, 
      message: 'Internal server error: ' + error.message 
    }, { status: 500 });
  }
});