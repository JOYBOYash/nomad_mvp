import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { db } from '../lib/db';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ArrowLeft, Loader2, Landmark, Users, Building, HelpCircle, ShieldAlert } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { OrganizationType } from '../types';

export function CreateOrganization() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<OrganizationType>('Community');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [socialTwitter, setSocialTwitter] = useState('');
  const [socialLinkedin, setSocialLinkedin] = useState('');

  const orgTypes: { value: OrganizationType; label: string; icon: any; desc: string }[] = [
    { value: 'University', label: 'University', icon: Landmark, desc: 'Official academic institution or department' },
    { value: 'Student Club', label: 'Student Club', icon: Users, desc: 'Registered student organization or chapter' },
    { value: 'Community', label: 'Community', icon: HelpCircle, desc: 'Public or local technology and developer group' },
    { value: 'Company', label: 'Company / Startup', icon: Building, desc: 'Enterprise, business entity, or business sponsor' },
    { value: 'Sponsor', label: 'Sponsor', icon: ShieldAlert, desc: 'Financial backer or brand affiliate' }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Organization Name is required");
      return;
    }
    if (!description.trim()) {
      toast.error("Organization Description is required");
      return;
    }

    setLoading(true);
    try {
      const org = await db.createOrganization(
        user!.id,
        name.trim(),
        description.trim(),
        type,
        logoUrl.trim() || undefined,
        coverImageUrl.trim() || undefined,
        websiteUrl.trim() || undefined,
        email.trim() || undefined,
        socialTwitter.trim() || undefined,
        socialLinkedin.trim() || undefined,
        location.trim() || undefined
      );
      toast.success("Organization created successfully! 🎉");
      navigate(`/organizations/${org.id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to create organization.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white pt-24 pb-20 px-4 md:px-8 font-sans">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            onClick={() => navigate(-1)} 
            className="w-10 h-10 rounded-full border border-[#2A2A2A] flex items-center justify-center hover:bg-[#1A1A1A] text-zinc-400 p-0"
          >
            <ArrowLeft size={16} />
          </Button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Form an Organization</h1>
            <p className="text-zinc-500 text-sm mt-0.5">Establish a brand, host multiple events, and coordinate teams collectively.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Card */}
          <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl overflow-hidden shadow-2xl">
            <CardContent className="p-6 md:p-8 space-y-6">
              
              {/* Org Type Selection */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Organization Type</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {orgTypes.map(item => {
                    const Icon = item.icon;
                    const active = type === item.value;
                    return (
                      <div
                        key={item.value}
                        onClick={() => setType(item.value)}
                        className={`p-4 rounded-xl border cursor-pointer transition-all flex gap-3 text-left items-start select-none ${
                          active 
                            ? 'bg-[#c9ff00]/10 border-[#c9ff00] text-white' 
                            : 'bg-[#1A1A1A]/40 border-[#2A2A2A] text-zinc-400 hover:border-[#c9ff00]/40'
                        }`}
                      >
                        <Icon size={20} className={active ? 'text-[#c9ff00] mt-0.5' : 'text-zinc-500 mt-0.5'} />
                        <div>
                          <span className="font-bold text-sm block">{item.label}</span>
                          <span className="text-[11px] text-zinc-500 block leading-tight mt-0.5">{item.desc}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Name & Desc */}
              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Organization Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 text-white font-sans text-sm placeholder:text-zinc-600 transition-all"
                    placeholder="e.g. Stanford Developers Association"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Description</label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="w-full p-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 text-white font-sans text-sm placeholder:text-zinc-600 transition-all resize-none"
                    placeholder="Tell your audience about your group's mission, goals, or community."
                  />
                </div>
              </div>

              {/* Advanced Contact / Social */}
              <div className="border-t border-[#2A2A2A] pt-6 space-y-6">
                <h3 className="text-xs font-bold text-[#c9ff00] uppercase tracking-wider">Branding & Social Metadata</h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">Logo Image URL</label>
                    <input
                      type="url"
                      value={logoUrl}
                      onChange={e => setLogoUrl(e.target.value)}
                      className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 text-white font-sans text-sm placeholder:text-zinc-600 transition-all"
                      placeholder="https://api.dicebear.com/..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">Cover Image URL</label>
                    <input
                      type="url"
                      value={coverImageUrl}
                      onChange={e => setCoverImageUrl(e.target.value)}
                      className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 text-white font-sans text-sm placeholder:text-zinc-600 transition-all"
                      placeholder="https://picsum.photos/..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">Website URL</label>
                    <input
                      type="url"
                      value={websiteUrl}
                      onChange={e => setWebsiteUrl(e.target.value)}
                      className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 text-white font-sans text-sm placeholder:text-zinc-600 transition-all"
                      placeholder="https://example.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">Contact Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 text-white font-sans text-sm placeholder:text-zinc-600 transition-all"
                      placeholder="info@yourorg.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">HQ Location</label>
                    <input
                      type="text"
                      value={location}
                      onChange={e => setLocation(e.target.value)}
                      className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 text-white font-sans text-sm placeholder:text-zinc-600 transition-all"
                      placeholder="e.g. San Francisco, CA"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">Twitter URL</label>
                    <input
                      type="url"
                      value={socialTwitter}
                      onChange={e => setSocialTwitter(e.target.value)}
                      className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 text-white font-sans text-sm placeholder:text-zinc-600 transition-all"
                      placeholder="https://twitter.com/..."
                    />
                  </div>
                  <div className="col-span-1 sm:col-span-2 space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">LinkedIn URL</label>
                    <input
                      type="url"
                      value={socialLinkedin}
                      onChange={e => setSocialLinkedin(e.target.value)}
                      className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 text-white font-sans text-sm placeholder:text-zinc-600 transition-all"
                      placeholder="https://linkedin.com/company/..."
                    />
                  </div>
                </div>
              </div>

            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(-1)}
              className="h-11 px-6 rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              className="h-11 px-8 rounded-xl text-xs font-bold shrink-0 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Creating Organization...</span>
                </>
              ) : (
                <span>Establish Organization</span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
