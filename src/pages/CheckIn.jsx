import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, CheckCircle2, XCircle, UserCheck, Ticket, Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function CheckIn() {
  const [selectedEventId, setSelectedEventId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [pin, setPin] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [members, setMembers] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Fetch all events
  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: () => base44.entities.Event.list('-start_date', 100),
  });

  // Search members from Hub API
  useEffect(() => {
    const searchMembers = async () => {
      if (!searchQuery || searchQuery.length < 2) {
        setMembers([]);
        return;
      }

      setIsSearching(true);
      try {
        const response = await base44.functions.invoke('searchHubMember', { query: searchQuery });
        setMembers(response.data.members || []);
      } catch (error) {
        toast.error('Failed to search members');
        setMembers([]);
      } finally {
        setIsSearching(false);
      }
    };

    const timer = setTimeout(searchMembers, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const selectedEvent = events.find(e => e.id === selectedEventId);

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    setSearchQuery(user.name);
    setPin("");
    setValidationResult(null);
  };

  const handleValidatePunchPass = async () => {
    if (!selectedUser || !pin || !selectedEventId) {
      toast.error("Please select an event, user, and enter PIN");
      return;
    }

    if (pin.length !== 4 || !/^\d+$/.test(pin)) {
      toast.error("PIN must be 4 digits");
      return;
    }

    setIsValidating(true);
    try {
      const result = await base44.functions.invoke('checkInWithJoyCoins', {
        memberId: selectedUser.id,
        memberEmail: selectedUser.email,
        memberPin: pin,
        eventId: selectedEventId,
        coinCost: selectedEvent.joy_coin_cost ?? selectedEvent.punch_cost ?? 1
      });

      if (result.data.success) {
        setValidationResult({ 
          success: true, 
          punches_remaining: result.data.newBalance,
          message: result.data.message
        });
        toast.success(`✅ ${selectedUser.name} checked in!`);
        // Reset for next check-in
        setTimeout(() => {
          setSelectedUser(null);
          setSearchQuery("");
          setPin("");
          setValidationResult(null);
        }, 3000);
      } else {
        setValidationResult({ success: false, message: result.data.error });
        toast.error(result.data.error || "Check-in failed");
      }
    } catch (error) {
      const errorMsg = error.response?.data?.error || error.message || "Check-in failed";
      toast.error(errorMsg);
      setValidationResult({ success: false, message: errorMsg });
    } finally {
      setIsValidating(false);
    }
  };

  const handlePinKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleValidatePunchPass();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-2">
            <UserCheck className="h-8 w-8 text-amber-500" />
            <h1 className="text-4xl font-bold text-slate-100">Event Check-In</h1>
          </div>
          <p className="text-slate-400">Verify and check in attendees with Community Pass</p>
        </div>

        {/* Event Selection */}
        <Card className="bg-slate-900/50 border-slate-800 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-slate-100 flex items-center gap-2">
              <Ticket className="h-5 w-5 text-amber-500" />
              Select Event
            </CardTitle>
            <CardDescription className="text-slate-400">
              Choose the event you're checking people into
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedEventId} onValueChange={setSelectedEventId}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-100">
                <SelectValue placeholder="Select an event..." />
              </SelectTrigger>
              <SelectContent>
                {events
                  .filter(event => event.joy_coin_enabled || event.punch_pass_accepted)
                  .map((event) => (
                    <SelectItem key={event.id} value={event.id}>
                      {event.title} - {new Date(event.start_date).toLocaleDateString()}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            {selectedEvent && (
              <div className="mt-3 p-3 bg-slate-800/50 rounded-lg">
                <p className="text-sm text-slate-300">{selectedEvent.title}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {new Date(selectedEvent.start_date).toLocaleString()}
                </p>
                <Badge className="mt-2 bg-amber-500/10 text-amber-500 border-amber-500/30">
                  Joy Coin cost: {selectedEvent.joy_coin_cost ?? selectedEvent.punch_cost ?? 1} coin{(selectedEvent.joy_coin_cost ?? selectedEvent.punch_cost ?? 1) > 1 ? 's' : ''}
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Check-in Card */}
        {selectedEventId && (
          <Card className="bg-slate-900/50 border-slate-800 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-slate-100 flex items-center gap-2">
                <Search className="h-5 w-5 text-amber-500" />
                Find Attendee
              </CardTitle>
              <CardDescription className="text-slate-400">
                Search by name or email, then enter their PIN to check them in
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Search */}
              <div className="space-y-2">
                <Label className="text-slate-200">Search Attendee</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-500" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSelectedUser(null);
                      setValidationResult(null);
                    }}
                    placeholder="Type name or email..."
                    className="pl-10 bg-slate-800 border-slate-700 text-slate-100 text-lg h-14"
                  />
                </div>

                {/* Search Results */}
                {isSearching && (
                  <div className="mt-2 flex items-center justify-center py-4 bg-slate-800 border border-slate-700 rounded-lg">
                    <Loader2 className="h-5 w-5 animate-spin text-amber-500 mr-2" />
                    <span className="text-slate-400">Searching...</span>
                  </div>
                )}
                
                {!isSearching && searchQuery && !selectedUser && members.length > 0 && (
                  <div className="mt-2 bg-slate-800 border border-slate-700 rounded-lg divide-y divide-slate-700 max-h-64 overflow-y-auto">
                    {members.map((member) => (
                      <button
                        key={member.id}
                        onClick={() => handleUserSelect(member)}
                        className="w-full p-4 text-left border-2 border-transparent hover:border-amber-500 hover:bg-slate-700/50 transition-all rounded-lg"
                      >
                        <p className="font-medium text-slate-100">{member.name}</p>
                        <p className="text-sm text-slate-400">{member.email}</p>
                        <Badge className="mt-1 bg-amber-500/10 text-amber-500 border-amber-500/30 text-xs">
                          {(member.joy_coin_balance ?? member.punch_balance ?? 0)} coins
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}

                {!isSearching && searchQuery.length >= 2 && !selectedUser && members.length === 0 && (
                  <p className="text-sm text-slate-500 mt-2">No members found</p>
                )}
                
                {searchQuery.length > 0 && searchQuery.length < 2 && (
                  <p className="text-sm text-slate-500 mt-2">Type at least 2 characters to search</p>
                )}
              </div>

              {/* PIN Entry */}
              {selectedUser && !validationResult && (
                <div className="space-y-4 p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-100 text-lg">{selectedUser.name}</p>
                      <p className="text-sm text-slate-400">{selectedUser.email}</p>
                      <Badge className="mt-1 bg-amber-500/10 text-amber-500 border-amber-500/30">
                        Balance: {(selectedUser.joy_coin_balance ?? selectedUser.punch_balance ?? 0)} coins
                      </Badge>
                    </div>
                    <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/30">
                      Selected
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-slate-200 flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      Enter 4-Digit PIN
                    </Label>
                    <Input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                      onKeyPress={handlePinKeyPress}
                      placeholder="••••"
                      className="bg-slate-800 border-slate-700 text-slate-100 text-2xl text-center tracking-widest h-16"
                      autoFocus
                    />
                    <p className="text-xs text-slate-500">
                      Ask the attendee for their 4-digit PIN
                    </p>
                  </div>

                  <Button
                    onClick={handleValidatePunchPass}
                    disabled={pin.length !== 4 || isValidating}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-black font-semibold h-12 text-lg"
                  >
                    {isValidating ? "Validating..." : "Check In"}
                  </Button>
                </div>
              )}

              {/* Validation Result */}
              {validationResult && (
                <div className={cn(
                  "p-6 rounded-lg border-2 text-center space-y-3",
                  validationResult.success
                    ? "bg-emerald-500/10 border-emerald-500"
                    : "bg-red-500/10 border-red-500"
                )}>
                  {validationResult.success ? (
                    <>
                      <CheckCircle2 className="h-16 w-16 text-emerald-500 mx-auto" />
                      <div>
                        <h3 className="text-2xl font-bold text-emerald-500">Check-In Successful!</h3>
                        <p className="text-slate-300 mt-2">{selectedUser.name}</p>
                      </div>
                      {validationResult.punches_remaining !== undefined && (
                        <div className="pt-3 border-t border-emerald-500/30">
                          <p className="text-sm text-slate-400">Coins Remaining</p>
                          <p className="text-3xl font-bold text-emerald-500">
                            {validationResult.punches_remaining}
                          </p>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <XCircle className="h-16 w-16 text-red-500 mx-auto" />
                      <div>
                        <h3 className="text-2xl font-bold text-red-500">Check-In Failed</h3>
                        <p className="text-slate-300 mt-2">{validationResult.message}</p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        {!selectedEventId && (
          <Card className="bg-slate-900/50 border-slate-800 backdrop-blur">
            <CardContent className="pt-6">
              <div className="text-center text-slate-400 space-y-4">
                <UserCheck className="h-12 w-12 text-slate-600 mx-auto" />
                <div>
                  <p className="font-medium text-slate-300">Get Started</p>
                  <p className="text-sm mt-1">Select an event above to begin checking in attendees</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}