import React, { useState, useEffect } from 'react';
import { Event, EventTeam } from '@/src/types';
import { db } from '@/src/lib/db';
import { offlineSyncService } from '@/src/lib/offlineSyncService';
import { Card, CardContent } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Badge } from '@/src/components/ui/Badge';
import { 
  X, Users, User, CreditCard, Ticket, Sparkles, Loader2, 
  CheckCircle, ShieldAlert, Award, ChevronRight, MessageSquare, ArrowLeft 
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface RegistrationModalProps {
  event: Event;
  userId: string;
  onClose: () => void;
  onSuccess: (status: string) => void;
}

export function RegistrationModal({ event, userId, onClose, onSuccess }: RegistrationModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1); // 1: Select Type, 2: Details & Promo, 3: Payment
  const [loading, setLoading] = useState(false);

  // Form State
  const [regType, setRegType] = useState<'Solo' | 'Group'>('Solo');
  const [promoCode, setPromoCode] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [appliedPromo, setAppliedPromo] = useState('');

  // Team Registration Specifics
  const [teamMode, setTeamMode] = useState<'Create' | 'Join'>('Create');
  const [teamName, setTeamName] = useState('');
  const [teamJoinId, setTeamJoinId] = useState('');
  const [availableTeams, setAvailableTeams] = useState<{ team: EventTeam; membersCount: number }[]>([]);

  // Payment Inputs
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  // Load active teams for group selection
  useEffect(() => {
    if (event.id) {
      db.getEventTeams(event.id).then(teamsData => {
        setAvailableTeams(teamsData.map(t => ({
          team: t.team,
          membersCount: t.members.length
        })));
      });
    }
  }, [event.id]);

  // Load saved referral code from localStorage
  useEffect(() => {
    const savedRef = localStorage.getItem('nomad_referral_code');
    if (savedRef) {
      setReferralCode(savedRef);
    }
  }, []);

  // Pricing calculations
  const basePrice = regType === 'Solo' ? (event.soloPrice || 0) : (event.teamPrice || 0);
  const finalPrice = Math.max(0, basePrice - (basePrice * discountPercent) / 100);
  const isPaid = event.isPaid && basePrice > 0;

  const handleApplyPromo = () => {
    if (!promoCode.trim()) return;
    
    // Check codes
    const codes = event.discountCodes || [];
    const matched = codes.find(c => c.code.toUpperCase() === promoCode.trim().toUpperCase());
    
    if (matched) {
      const pct = (matched as any).percent || (matched as any).discountPercent || 0;
      setDiscountPercent(pct);
      setAppliedPromo(matched.code.toUpperCase());
      toast.success(`Discount applied! ${pct}% OFF`);
    } else {
      toast.error("Invalid discount code");
    }
  };

  const handleNextStep = () => {
    if (regType === 'Group' && teamMode === 'Create' && !teamName.trim()) {
      toast.error("Please enter a Team Name");
      return;
    }
    if (regType === 'Group' && teamMode === 'Join' && !teamJoinId) {
      toast.error("Please select a Team to join");
      return;
    }

    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      if (isPaid) {
        setStep(3);
      } else {
        processRegistration();
      }
    }
  };

  const processRegistration = async () => {
    setLoading(true);

    // If offline, queue registration in offline sync service
    if (!navigator.onLine) {
      offlineSyncService.enqueue({
        type: 'SUBMIT_REGISTRATION',
        eventId: event.id,
        userId,
        payload: {
          regType,
          referralCode: referralCode.trim() || undefined,
          appliedPromo: appliedPromo || undefined
        }
      });
      toast.success("Offline mode: Registration saved locally! It will automatically sync as soon as you're online.");
      onSuccess('Approved');
      setLoading(false);
      return;
    }

    try {
      let teamIdToUse = undefined;

      // 1. Group flow
      if (regType === 'Group') {
        if (teamMode === 'Create') {
          const newTeam = await db.createTeam(event.id, teamName.trim(), userId);
          teamIdToUse = newTeam.id;
          toast.success(`Team "${teamName}" created successfully!`);
        } else {
          await db.acceptTeamInvitation(teamJoinId, userId);
          teamIdToUse = teamJoinId;
          toast.success("Joined selected team!");
        }
      }

      // 2. Submit Event Registration
      const regStatus = event.registrationApprovalRequired ? 'Pending' : 'Approved';
      const reference = isPaid ? `TX-${Math.floor(Math.random() * 900000 + 100000)}` : undefined;

      await db.createRegistration(
        userId,
        event.id,
        regType,
        isPaid ? 'Paid' : 'Free',
        referralCode.trim() || undefined,
        teamIdToUse,
        appliedPromo || undefined,
        event.soloPrice,
        event.teamPrice,
        event.currency || 'USD',
        reference
      );

      toast.success(
        event.registrationApprovalRequired 
          ? "Registration submitted for organizer approval! ⏳" 
          : "Registration complete! You're in! 🎉"
      );

      onSuccess(regStatus);
    } catch (err: any) {
      // If network error, offer fallback queue
      offlineSyncService.enqueue({
        type: 'SUBMIT_REGISTRATION',
        eventId: event.id,
        userId,
        payload: {
          regType,
          referralCode: referralCode.trim() || undefined,
          appliedPromo: appliedPromo || undefined
        }
      });
      toast.success("Registration saved locally and queued for automatic sync.");
      onSuccess('Approved');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-[#131313] border border-[#2A2A2A] rounded-2xl overflow-hidden shadow-2xl text-left animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2A2A2A] p-5">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">Register for {event.name}</h3>
            <p className="text-[11px] text-zinc-500 mt-0.5">Please finalize your participation settings below.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          
          {/* STEP 1: Select Type */}
          {step === 1 && (
            <div className="space-y-5">
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Registration Mode</label>
              <div className="grid grid-cols-2 gap-4">
                {/* Solo Option */}
                <div 
                  onClick={() => setRegType('Solo')}
                  className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col gap-2 select-none ${
                    regType === 'Solo' 
                      ? 'bg-[#c9ff00]/10 border-[#c9ff00] text-white' 
                      : 'bg-[#1A1A1A]/40 border-[#2A2A2A] text-zinc-400 hover:border-[#c9ff00]/40'
                  }`}
                >
                  <User size={24} className={regType === 'Solo' ? 'text-[#c9ff00]' : 'text-zinc-500'} />
                  <div>
                    <span className="font-bold text-sm block">Solo Participant</span>
                    <span className="text-[10px] text-zinc-500 block leading-normal mt-0.5">Register individually and get a unique pass.</span>
                  </div>
                </div>

                {/* Group Option (Only if maxTeamSize is > 1) */}
                <div 
                  onClick={() => {
                    if ((event.maxTeamSize || 1) <= 1) {
                      toast.error("This event only supports solo registration.");
                      return;
                    }
                    setRegType('Group');
                  }}
                  className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col gap-2 select-none ${
                    (event.maxTeamSize || 1) <= 1 ? 'opacity-50 cursor-not-allowed' : ''
                  } ${
                    regType === 'Group' 
                      ? 'bg-[#c9ff00]/10 border-[#c9ff00] text-white' 
                      : 'bg-[#1A1A1A]/40 border-[#2A2A2A] text-zinc-400 hover:border-[#c9ff00]/40'
                  }`}
                >
                  <Users size={24} className={regType === 'Group' ? 'text-[#c9ff00]' : 'text-zinc-500'} />
                  <div>
                    <span className="font-bold text-sm block">Team / Group</span>
                    <span className="text-[10px] text-zinc-500 block leading-normal mt-0.5">Create or join a team (Max {event.maxTeamSize || 4} members).</span>
                  </div>
                </div>
              </div>

              {/* Group Settings inside Step 1 */}
              {regType === 'Group' && (
                <div className="pt-4 border-t border-[#2A2A2A] space-y-4">
                  <div className="flex gap-2 p-1 bg-[#1A1A1A]/60 rounded-lg border border-[#2A2A2A]">
                    <button
                      type="button"
                      onClick={() => setTeamMode('Create')}
                      className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${
                        teamMode === 'Create' ? 'bg-[#c9ff00] text-black shadow' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Create Team
                    </button>
                    <button
                      type="button"
                      onClick={() => setTeamMode('Join')}
                      className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${
                        teamMode === 'Join' ? 'bg-[#c9ff00] text-black shadow' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Join Team
                    </button>
                  </div>

                  {teamMode === 'Create' ? (
                    <div className="space-y-1.5 text-left">
                      <label className="text-[11px] font-semibold text-zinc-400">Team Name</label>
                      <input
                        type="text"
                        value={teamName}
                        onChange={e => setTeamName(e.target.value)}
                        placeholder="e.g. Apex Predators"
                        className="w-full h-10 px-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-left">
                      <label className="text-[11px] font-semibold text-zinc-400">Select Available Team</label>
                      {availableTeams.length === 0 ? (
                        <p className="text-zinc-600 text-xs py-2">No teams active yet. Create one above!</p>
                      ) : (
                        <select
                          value={teamJoinId}
                          onChange={e => setTeamJoinId(e.target.value)}
                          className="w-full h-10 px-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                        >
                          <option value="" className="bg-zinc-900">Select a team...</option>
                          {availableTeams.map(t => (
                            <option key={t.team.id} value={t.team.id} className="bg-zinc-900">
                              {t.team.name} ({t.membersCount} members)
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Details, Promo Code, Referrals */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Optional Referral Tracker */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Referral Code</label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={e => setReferralCode(e.target.value)}
                  placeholder="e.g. NOMAD-E57A"
                  className="w-full h-10 px-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                />
                <p className="text-[10px] text-zinc-500">Were you invited by another Nomad? Enter their referral code here.</p>
              </div>

              {/* Optional Discount Code */}
              {isPaid && (
                <div className="space-y-1.5 pt-4 border-t border-[#2A2A2A]">
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Promo / Discount Code</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoCode}
                      onChange={e => setPromoCode(e.target.value)}
                      placeholder="e.g. EARLYBIRD30"
                      className="flex-1 h-10 px-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-sm text-white uppercase"
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={handleApplyPromo}
                      className="h-10 px-4 rounded-lg font-bold text-xs"
                    >
                      Apply
                    </Button>
                  </div>
                  {appliedPromo && (
                    <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5 mt-1">
                      <Sparkles size={12} />
                      Promo code "{appliedPromo}" successfully applied ({discountPercent}% OFF!)
                    </span>
                  )}
                </div>
              )}

              {/* Price Breakdown */}
              <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] p-4 rounded-xl space-y-3 pt-4">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Ticket Invoice Overview</h4>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Registration Type</span>
                    <span className="text-white font-medium">{regType} Pass</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Base Cost</span>
                    <span className="text-white font-medium">{isPaid ? `${basePrice} ${event.currency || 'USD'}` : 'FREE'}</span>
                  </div>
                  {appliedPromo && (
                    <div className="flex justify-between text-emerald-400 font-semibold">
                      <span>Promo Discount</span>
                      <span>-{discountPercent}%</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#2A2A2A]/40 pt-2 text-sm font-bold text-white">
                    <span>Total Cost Due</span>
                    <span className="text-[#c9ff00]">{isPaid ? `${finalPrice.toFixed(2)} ${event.currency || 'USD'}` : 'FREE'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Payments */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="bg-[#c9ff00]/10 border border-[#c9ff00]/30 p-4 rounded-xl flex gap-3 text-xs text-zinc-300 leading-relaxed">
                <CreditCard size={18} className="text-[#c9ff00] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#c9ff00] block mb-1">Secure Checkout</span>
                  <span>Payments are processed securely. Please enter any standard mock or demo card credentials to proceed.</span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5 text-left">
                  <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Card Number</label>
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={e => setCardNumber(e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim())}
                    maxLength={19}
                    placeholder="4242 4242 4242 4242"
                    className="w-full h-10 px-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5 text-left">
                    <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">Expiry Date</label>
                    <input
                      type="text"
                      required
                      placeholder="MM/YY"
                      value={cardExpiry}
                      onChange={e => setCardExpiry(e.target.value)}
                      maxLength={5}
                      className="w-full h-10 px-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                    />
                  </div>
                  <div className="space-y-1.5 text-left">
                    <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">CVC</label>
                    <input
                      type="password"
                      required
                      placeholder="•••"
                      value={cardCvc}
                      onChange={e => setCardCvc(e.target.value)}
                      maxLength={4}
                      className="w-full h-10 px-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] p-4 rounded-xl text-xs text-zinc-400 flex justify-between font-bold">
                <span>Paying Due:</span>
                <span className="text-[#c9ff00]">{finalPrice.toFixed(2)} {event.currency || 'USD'}</span>
              </div>
            </div>
          )}

        </div>

        {/* Footer Navigation */}
        <div className="border-t border-[#2A2A2A] p-4 sm:p-5 flex items-center justify-between gap-3 bg-[#1A1A1A]/10">
          <div className="shrink-0">
            {step > 1 && (
              <Button 
                variant="outline" 
                onClick={() => setStep((step - 1) as any)}
                className="h-10 w-10 p-0 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white bg-black/20 border-[#2A2A2A]"
                title="Back"
              >
                <ArrowLeft size={16} />
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
            <Button 
              variant="outline" 
              onClick={onClose}
              className="h-10 px-3 sm:px-4 rounded-lg text-xs font-semibold whitespace-nowrap bg-black/20 border-[#2A2A2A]"
            >
              Cancel
            </Button>
            <Button 
              variant="primary" 
              onClick={handleNextStep}
              disabled={loading}
              className="h-10 px-4 sm:px-5 rounded-lg bg-[#c9ff00] hover:bg-[#b1e500] text-black font-black text-xs flex items-center justify-center gap-1.5 whitespace-nowrap flex-1 sm:flex-initial text-center justify-center min-w-0 shadow-md"
            >
              {loading ? (
                <>
                  <Loader2 size={13} className="animate-spin shrink-0" />
                  <span className="truncate">Processing...</span>
                </>
              ) : step === 3 || (step === 2 && !isPaid) ? (
                <span className="truncate">Complete</span>
              ) : (
                <>
                  <span className="truncate">Continue</span>
                  <ChevronRight size={13} className="shrink-0" />
                </>
              )}
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
}
