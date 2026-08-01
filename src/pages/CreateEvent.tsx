import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { db } from '../lib/db';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { motion, AnimatePresence } from 'motion/react';
import { CalendarRange, Image as ImageIcon, CheckCircle, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface EventFormState {
  name: string;
  description: string;
  category: string;
  tags: string;
  startDate: string;
  endDate: string;
  locationAddress: string;
  lat: string;
  lng: string;
}

const DEFAULT_STATE: EventFormState = {
  name: '',
  description: '',
  category: '',
  tags: '',
  startDate: '',
  endDate: '',
  locationAddress: '',
  lat: '',
  lng: '',
};

export function CreateEvent() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isSaved, setIsSaved] = useState(true);

  // Get today's local date in YYYY-MM-DD format
  const todayString = (() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  })();

  // 1. Initialize form state with local storage draft if available
  const [formState, setFormState] = useState<EventFormState>(() => {
    const saved = localStorage.getItem('nomad_event_draft');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_STATE;
      }
    }
    return DEFAULT_STATE;
  });

  // Load saved cover image preview from local storage if available
  useEffect(() => {
    const savedImg = localStorage.getItem('nomad_event_draft_image');
    if (savedImg) {
      setImagePreview(savedImg);
    }
  }, []);

  // 2. Autosave state to localStorage on modification
  useEffect(() => {
    setIsSaved(false);
    const timeout = setTimeout(() => {
      localStorage.setItem('nomad_event_draft', JSON.stringify(formState));
      if (imagePreview) {
        try {
          localStorage.setItem('nomad_event_draft_image', imagePreview);
        } catch (e) {
          // LocalStorage might be full for large images, ignore gracefully
        }
      }
      setIsSaved(true);
    }, 600); // Debounced autosave

    return () => clearTimeout(timeout);
  }, [formState, imagePreview]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file);
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error("Please upload a valid image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const resultStr = event.target?.result as string;
      if (!resultStr) return;

      // If file is under 3.5MB, keep 100% loss-free original data URL
      if (file.size <= 3.5 * 1024 * 1024) {
        setImagePreview(resultStr);
        return;
      }

      // For larger files, scale cleanly up to 1920px with crisp 0.95 quality
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 1920;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
        }

        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
        setImagePreview(dataUrl);
      };
      img.src = resultStr;
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const validateStep = (step: number) => {
    if (step === 1) {
      if (!formState.name.trim()) {
        toast.error("Event Name is required");
        return false;
      }
      if (!formState.description.trim()) {
        toast.error("Event Description is required");
        return false;
      }
    }
    if (step === 2) {
      if (!formState.category) {
        toast.error("Category selection is required");
        return false;
      }
    }
    if (step === 3) {
      if (!formState.startDate) {
        toast.error("Start Date is required");
        return false;
      }
      if (!formState.endDate) {
        toast.error("End Date is required");
        return false;
      }
      if (formState.startDate < todayString) {
        toast.error("Start Date cannot be a date behind the current day's date");
        return false;
      }
      if (new Date(formState.startDate) > new Date(formState.endDate)) {
        toast.error("Start Date cannot be later than End Date");
        return false;
      }
      
      // Enforce maximum event duration of 14 days (2 weeks)
      const start = new Date(formState.startDate);
      const end = new Date(formState.endDate);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > 14) {
        toast.error("Live events cannot exceed 14 days (2 weeks) in duration");
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => prev - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      return;
    }

    setLoading(true);
    const tags = formState.tags.split(',').map(t => t.trim()).filter(t => t.length > 0);
    const lat = parseFloat(formState.lat);
    const lng = parseFloat(formState.lng);
    const imageUrl = imagePreview || `https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80`;

    try {
      const event = await db.createEvent(
        user!.id,
        formState.name,
        formState.description,
        formState.startDate,
        formState.endDate,
        imageUrl,
        formState.category,
        tags,
        formState.locationAddress,
        isNaN(lat) ? undefined : lat,
        isNaN(lng) ? undefined : lng,
        undefined, // organizationId
        'Upcoming' // status
      );

      // Clear draft storage
      localStorage.removeItem('nomad_event_draft');
      localStorage.removeItem('nomad_event_draft_image');

      toast.success("Event successfully created!");
      navigate(`/events/${event.id}`);
    } catch (error) {
      toast.error("Failed to create event. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { num: 1, label: 'Basics' },
    { num: 2, label: 'Categorization' },
    { num: 3, label: 'Venue & Dates' },
    { num: 4, label: 'Media & Review' }
  ];

  return (
    <div className="max-w-2xl mx-auto pb-24 space-y-10">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-sans font-bold text-white tracking-tight">Create Event</h1>
          <p className="text-sm text-zinc-400 mt-1">Configure your event, setup coordinates, and prepare your launch.</p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-center px-3 py-1.5 bg-[#131313] border border-[#2A2A2A] rounded-full text-xs font-medium text-zinc-400">
          <CheckCircle size={14} className={isSaved ? "text-[#c9ff00]" : "text-zinc-600 animate-pulse"} />
          <span>{isSaved ? "Draft Auto-Saved" : "Saving Draft..."}</span>
        </div>
      </div>

      {/* Stepper Progress Indicator */}
      <div className="relative w-full pt-2">
        {/* Connection Bar Background */}
        <div className="absolute left-[12.5%] right-[12.5%] top-[26px] h-[2px] bg-[#1A1A1A] z-0"></div>
        {/* Fill Indicator */}
        <div className="absolute left-[12.5%] right-[12.5%] top-[26px] h-[2px] z-0 pointer-events-none">
          <div 
            className="h-full bg-[#c9ff00] transition-all duration-300"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          ></div>
        </div>

        <div className="relative flex justify-between w-full z-10">
          {steps.map((s) => (
            <div key={s.num} className="flex flex-col items-center w-1/4">
              <button
                onClick={() => {
                  if (s.num < currentStep) setCurrentStep(s.num);
                }}
                disabled={s.num >= currentStep}
                className={`w-9 h-9 rounded-full flex items-center justify-center font-sans font-bold text-xs border transition-all duration-300 select-none ${
                  currentStep === s.num
                    ? 'bg-black border-[#c9ff00] text-[#c9ff00] shadow-[0_0_12px_rgba(201,255,0,0.3)] scale-110'
                    : currentStep > s.num
                    ? 'bg-[#c9ff00] border-[#c9ff00] text-black cursor-pointer'
                    : 'bg-[#131313] border-[#2A2A2A] text-zinc-500'
                }`}
              >
                {s.num}
              </button>
              <span className={`text-[11px] font-semibold font-sans mt-2 tracking-tight text-center ${currentStep === s.num ? 'text-white' : 'text-zinc-500'}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Form Content Area */}
      <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl shadow-xl overflow-hidden">
        <CardContent className="p-8">
          <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="border-b border-[#2A2A2A] pb-4 mb-6">
                  <h3 className="text-lg font-bold text-white font-sans">Event Basics</h3>
                  <p className="text-xs text-zinc-400 mt-1">Let's start with the central information regarding your project.</p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="name" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Event Name</label>
                  <input 
                    required 
                    id="name" 
                    name="name" 
                    type="text" 
                    value={formState.name}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 transition-all text-white font-sans text-sm placeholder:text-zinc-600" 
                    placeholder="e.g. Nomad Hackfest & Pizza Jam" 
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="description" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Description</label>
                  <textarea 
                    required 
                    id="description" 
                    name="description" 
                    rows={6} 
                    value={formState.description}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 transition-all text-white font-sans text-sm placeholder:text-zinc-600 resize-none" 
                    placeholder="Provide a compelling overview of what participants can expect, who's hosting, and key highlights..."
                  />
                </div>
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="border-b border-[#2A2A2A] pb-4 mb-6">
                  <h3 className="text-lg font-bold text-white font-sans">Categorization & Keywords</h3>
                  <p className="text-xs text-zinc-400 mt-1">Help community members and attendees filter and discover your event quickly.</p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="category" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Category</label>
                  <select 
                    id="category" 
                    name="category" 
                    value={formState.category}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] transition-all text-white font-sans text-sm cursor-pointer"
                  >
                    <option value="" disabled className="bg-[#131313] text-zinc-500">Select a category...</option>
                    <option value="Technology" className="bg-[#131313] text-white">Technology</option>
                    <option value="Music" className="bg-[#131313] text-white">Music</option>
                    <option value="Sports" className="bg-[#131313] text-white">Sports</option>
                    <option value="Art" className="bg-[#131313] text-white">Art</option>
                    <option value="Food & Drink" className="bg-[#131313] text-white">Food & Drink</option>
                    <option value="Networking" className="bg-[#131313] text-white">Networking</option>
                    <option value="Other" className="bg-[#131313] text-white">Other</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label htmlFor="tags" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Tags (Comma Separated)</label>
                  <input 
                    id="tags" 
                    name="tags" 
                    type="text" 
                    value={formState.tags}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 transition-all text-white font-sans text-sm placeholder:text-zinc-600" 
                    placeholder="e.g. startup, coding, design, rust" 
                  />
                  <p className="text-[11px] text-zinc-500">Separate keywords with commas to optimize indexing.</p>
                </div>
              </motion.div>
            )}

            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <div className="border-b border-[#2A2A2A] pb-4 mb-6">
                  <h3 className="text-lg font-bold text-white font-sans">Venue, Timings & Coordinates</h3>
                  <p className="text-xs text-zinc-400 mt-1">Coordinate meeting times and supply geometric points to help attendees plot routes.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label htmlFor="startDate" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Start Date</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                        <CalendarRange size={14} />
                      </div>
                      <input 
                        required 
                        id="startDate" 
                        name="startDate" 
                        type="date" 
                        min={todayString}
                        value={formState.startDate}
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-4 py-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] transition-all text-white font-sans text-sm" 
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="endDate" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">End Date</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                        <CalendarRange size={14} />
                      </div>
                      <input 
                        required 
                        id="endDate" 
                        name="endDate" 
                        type="date" 
                        min={formState.startDate || todayString}
                        value={formState.endDate}
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-4 py-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] transition-all text-white font-sans text-sm" 
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="locationAddress" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Location Address</label>
                  <input 
                    id="locationAddress" 
                    name="locationAddress" 
                    type="text" 
                    value={formState.locationAddress}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 transition-all text-white font-sans text-sm placeholder:text-zinc-600" 
                    placeholder="e.g. 500 Figma Boulevard, San Francisco, CA" 
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-2">
                    <label htmlFor="lat" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Latitude (Optional)</label>
                    <input 
                      id="lat" 
                      name="lat" 
                      type="number" 
                      step="any" 
                      value={formState.lat}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 transition-all text-white font-sans text-sm placeholder:text-zinc-600" 
                      placeholder="e.g. 37.7749" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="lng" className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Longitude (Optional)</label>
                    <input 
                      id="lng" 
                      name="lng" 
                      type="number" 
                      step="any" 
                      value={formState.lng}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] focus:ring-1 focus:ring-[#c9ff00]/10 transition-all text-white font-sans text-sm placeholder:text-zinc-600" 
                      placeholder="e.g. -122.4194" 
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {currentStep === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-8"
              >
                <div className="border-b border-[#2A2A2A] pb-4 mb-4">
                  <h3 className="text-lg font-bold text-white font-sans">Cover Image & Review</h3>
                  <p className="text-xs text-zinc-400 mt-1">Upload a high-fidelity banner and verify that details are accurate before launching.</p>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">Event Cover Image</label>
                  
                  <div 
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    className={`mt-1 flex justify-center border border-dashed rounded-xl transition-all relative overflow-hidden select-none cursor-pointer ${
                      dragActive ? 'bg-[#c9ff00]/5 border-[#c9ff00]' : 'bg-[#1A1A1A]/20 border-[#2A2A2A] hover:bg-[#1A1A1A]/30'
                    }`}
                  >
                    {imagePreview ? (
                      <div className="w-full text-center relative group p-2">
                        <img src={imagePreview} alt="Preview" className="max-h-64 mx-auto object-cover rounded-lg" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                          <label htmlFor="file-upload" className="cursor-pointer text-black font-semibold px-4 py-2 bg-[#c9ff00] rounded-xl hover:bg-[#b1e500] transition-all active:scale-95">
                            Change Banner Image
                          </label>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 text-center py-10 px-4 w-full">
                        <ImageIcon className="mx-auto h-10 w-10 text-zinc-600" />
                        <div className="flex text-sm text-zinc-400 justify-center">
                          <label htmlFor="file-upload" className="relative cursor-pointer rounded-md font-semibold text-[#c9ff00] hover:text-[#b1e500] transition-all px-1">
                            <span>Upload a cover banner</span>
                          </label>
                          <p className="pl-1">or drag and drop</p>
                        </div>
                        <p className="text-xs text-zinc-500">PNG, JPG up to 10MB (Recommended: 16:9 ratio)</p>
                      </div>
                    )}
                    <input id="file-upload" name="file-upload" type="file" accept="image/*" className="sr-only" onChange={handleImageChange} />
                  </div>
                </div>

                {/* Event Review Box */}
                <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] p-5 rounded-2xl space-y-4">
                  <h4 className="text-xs font-bold text-[#c9ff00] uppercase tracking-wider">Review Draft Settings</h4>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs font-sans">
                    <div>
                      <span className="text-zinc-500 block">NAME</span>
                      <span className="text-white font-medium line-clamp-1">{formState.name || 'Untitled Event'}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block">CATEGORY</span>
                      <span className="text-white font-medium">{formState.category || 'Not specified'}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block">START DATE</span>
                      <span className="text-white font-medium">{formState.startDate || 'Not specified'}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block">END DATE</span>
                      <span className="text-white font-medium">{formState.endDate || 'Not specified'}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-zinc-500 block">VENUE ADDRESS</span>
                      <span className="text-white font-medium line-clamp-1">{formState.locationAddress || 'Not specified'}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Sticky Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#131313]/90 border-t border-[#2A2A2A] backdrop-blur-md py-4 shadow-lg">
        <div className="max-w-2xl mx-auto px-5 sm:px-6 flex items-center justify-between">
          <div>
            {currentStep > 1 ? (
              <Button 
                variant="outline" 
                onClick={handleBack}
                className="h-10 px-4 rounded-xl flex items-center gap-1.5 text-xs font-semibold"
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </Button>
            ) : (
              <div />
            )}
          </div>

          <div className="flex items-center gap-3">
            {currentStep < 4 ? (
              <Button 
                variant="primary" 
                onClick={handleNext}
                className="h-10 px-5 rounded-xl flex items-center gap-1.5 text-xs font-semibold"
              >
                <span>Continue</span>
                <ArrowRight size={14} />
              </Button>
            ) : (
              <Button 
                variant="primary" 
                onClick={() => handleSubmit()}
                disabled={loading}
                className="h-10 px-6 rounded-xl flex items-center gap-1.5 text-xs font-bold"
              >
                {loading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <span>Publish Draft</span>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
