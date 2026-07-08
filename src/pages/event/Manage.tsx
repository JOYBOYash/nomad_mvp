import { useState, useEffect, FormEvent } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { Event } from '@/src/types';
import { useAuth } from '@/src/lib/AuthContext';
import { db } from '@/src/lib/db';
import { Card, CardHeader, CardContent } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Badge } from '@/src/components/ui/Badge';
import { toast } from 'react-hot-toast';

export function Manage() {
  const { event, reloadEvent } = useOutletContext<{ event: Event, reloadEvent: () => void }>();
  const { user } = useAuth();
  
  const [status, setStatus] = useState(event.status);
  const [participants, setParticipants] = useState<any[]>([]);
  const [bannedUsers, setBannedUsers] = useState<any[]>([]);
  const [confirmAction, setConfirmAction] = useState<{ type: 'status' | 'ban', payload: any, message: string } | null>(null);

  const [editName, setEditName] = useState(event.name);
  const [editDescription, setEditDescription] = useState(event.description);
  const [editCategory, setEditCategory] = useState(event.category || '');
  const [editTags, setEditTags] = useState(event.tags?.join(', ') || '');
  const [editLocation, setEditLocation] = useState(event.locationAddress || '');
  const [editLat, setEditLat] = useState(event.lat?.toString() || '');
  const [editLng, setEditLng] = useState(event.lng?.toString() || '');
  const [isUpdatingDetails, setIsUpdatingDetails] = useState(false);

  const allCategories = ['Technology', 'Music', 'Sports', 'Art', 'Food & Drink', 'Networking', 'Other'];

  if (event.creatorId !== user?.id) {
    return <div className="text-red-500">Unauthorized</div>;
  }

  const loadData = async () => {
    const p = await db.getEventParticipantsWithDetails(event.id);
    setParticipants(p);
    const b = await db.getBannedUsers(event.id);
    setBannedUsers(b);
  };

  useEffect(() => {
    setStatus(event.status);
    loadData();
  }, [event.id, event.status]);

  const requestStatusChange = (newStatus: 'Draft' | 'Upcoming' | 'Live' | 'Ended' | 'Canceled') => {
    if (status === 'Ended' || status === 'Canceled') {
      toast.error("Event has ended or is canceled. Status cannot be changed.");
      return;
    }
    setConfirmAction({
      type: 'status',
      payload: newStatus,
      message: `Are you sure you want to change the status to ${newStatus}? ${newStatus === 'Ended' || newStatus === 'Canceled' ? 'This action is irreversible.' : ''}`
    });
  };

  const executeStatusChange = async (newStatus: any) => {
    try {
      const updated = await db.setEventStatus(event.id, newStatus, user!.id);
      setStatus(updated.status);
      toast.success(`Event status successfully updated to ${updated.status}.`);
      reloadEvent();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const requestBan = (userId: string, userName: string) => {
    setConfirmAction({
      type: 'ban',
      payload: { userId, userName },
      message: `Are you sure you want to kick and ban ${userName}? They will no longer be able to access the event.`
    });
  };

  const executeBan = async ({ userId, userName }: any) => {
    try {
      const reason = "Violation of event rules";
      await db.banUser(event.id, userId, reason);
      toast.success(`User ${userName} has been banned.`);
      loadData();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleUpdateDetails = async (e: FormEvent) => {
    e.preventDefault();
    setIsUpdatingDetails(true);
    try {
      const tags = editTags.split(',').map(t => t.trim()).filter(t => t.length > 0);
      const lat = parseFloat(editLat);
      const lng = parseFloat(editLng);
      await db.updateEventDetails(event.id, user!.id, {
        name: editName,
        description: editDescription,
        category: editCategory,
        tags,
        locationAddress: editLocation || undefined,
        lat: isNaN(lat) ? undefined : lat,
        lng: isNaN(lng) ? undefined : lng
      });
      toast.success("Event details updated successfully!");
      reloadEvent();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsUpdatingDetails(false);
    }
  };

  const handleConfirm = () => {
    if (!confirmAction) return;
    if (confirmAction.type === 'status') executeStatusChange(confirmAction.payload);
    if (confirmAction.type === 'ban') executeBan(confirmAction.payload);
    setConfirmAction(null);
  };

  return (
    <div className="space-y-10">
      {confirmAction && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold text-slate-900 mb-2">Confirm Action</h3>
            <p className="text-slate-600 mb-6">{confirmAction.message}</p>
            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
              <Button onClick={handleConfirm} className={confirmAction.type === 'status' && (confirmAction.payload === 'Ended' || confirmAction.payload === 'Canceled') ? 'bg-red-600 hover:bg-red-700 text-white' : ''}>
                Confirm
              </Button>
            </div>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-3xl font-display font-bold text-slate-900">Manage Event</h1>
        <p className="text-slate-500 mt-2">Control event status and manage participants.</p>
      </div>

      <section>
        <h2 className="text-xl font-bold font-display mb-4 text-slate-900">Event Status</h2>
        <Card>
          <CardContent className="pt-6 flex flex-wrap gap-3 items-center">
            <Button variant={status === 'Draft' ? 'primary' : 'outline'} onClick={() => requestStatusChange('Draft')} disabled={status === 'Ended' || status === 'Canceled'}>Draft</Button>
            <Button variant={status === 'Upcoming' ? 'primary' : 'outline'} onClick={() => requestStatusChange('Upcoming')} disabled={status === 'Ended' || status === 'Canceled'}>Upcoming</Button>
            <Button variant={status === 'Live' ? 'primary' : 'outline'} className={status === 'Live' ? 'bg-green-600 hover:bg-green-700 text-white' : ''} onClick={() => requestStatusChange('Live')} disabled={status === 'Ended' || status === 'Canceled'}>Live</Button>
            <Button variant={status === 'Ended' ? 'primary' : 'outline'} onClick={() => requestStatusChange('Ended')} disabled={status === 'Ended' || status === 'Canceled'}>End Event</Button>
            <Button variant={status === 'Canceled' ? 'primary' : 'outline'} onClick={() => requestStatusChange('Canceled')} className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700" disabled={status === 'Canceled' || status === 'Ended'}>Cancel Event</Button>
            <div className="ml-auto text-sm text-slate-500 w-full sm:w-auto mt-4 sm:mt-0">
              Current: <strong className="text-slate-900">{status}</strong>
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <h2 className="text-xl font-bold font-display mb-4 text-slate-900">Event Details</h2>
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleUpdateDetails} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Name</label>
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                <textarea 
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 min-h-[100px]"
                  required
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                  <select 
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="">No Category</option>
                    {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tags (Comma Separated)</label>
                  <input 
                    type="text" 
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                    placeholder="e.g. startup, tech, networking"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Location Address</label>
                <input 
                  type="text" 
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  placeholder="e.g. 123 Main St"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Latitude (Optional)</label>
                  <input 
                    type="number" 
                    step="any"
                    value={editLat}
                    onChange={(e) => setEditLat(e.target.value)}
                    placeholder="e.g. 40.7128"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Longitude (Optional)</label>
                  <input 
                    type="number" 
                    step="any"
                    value={editLng}
                    onChange={(e) => setEditLng(e.target.value)}
                    placeholder="e.g. -74.0060"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isUpdatingDetails}>
                  {isUpdatingDetails ? 'Saving...' : 'Save Details'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </section>

      <section>
        <h2 className="text-xl font-bold font-display mb-4 text-slate-900">Participants</h2>
        <Card className="overflow-hidden">
          {participants.length === 0 ? (
            <div className="p-6 text-center text-slate-500">No participants yet.</div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {participants.map(p => (
                <div key={p.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                  <div className="flex items-center space-x-3">
                     <img src={p.user?.avatarUrl} alt={p.user?.name} className="w-8 h-8 rounded-full bg-slate-200" />
                     <div>
                       <div className="font-medium text-slate-900">{p.user?.name}</div>
                       <div className="text-xs text-slate-500">{p.user?.email}</div>
                     </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => requestBan(p.userId, p.user?.name)} className="text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200" disabled={status === 'Ended' || status === 'Canceled'}>
                    Kick / Ban
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      {bannedUsers.length > 0 && (
        <section>
          <h2 className="text-xl font-bold font-display mb-4 text-slate-900">Banned Users</h2>
          <Card className="overflow-hidden bg-red-50/30">
            <div className="divide-y divide-red-100 max-h-96 overflow-y-auto">
              {bannedUsers.map(b => (
                <div key={b.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                     <img src={b.user?.avatarUrl} alt={b.user?.name} className="w-8 h-8 rounded-full bg-slate-200 opacity-50 grayscale" />
                     <div>
                       <div className="font-medium text-slate-900 line-through text-slate-500">{b.user?.name}</div>
                       <div className="text-xs text-red-600 font-medium">Reason: {b.reason}</div>
                     </div>
                  </div>
                  <Badge variant="destructive">Banned</Badge>
                </div>
              ))}
            </div>
          </Card>
        </section>
      )}
    </div>
  );
}
