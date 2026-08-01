import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Copy, Check, Download, Share2, Calendar, MapPin, Sparkles, User as UserIcon } from 'lucide-react';
import { Event } from '@/src/types';
import { Button } from '@/src/components/ui/Button';
import toast from 'react-hot-toast';

interface ShareModalProps {
  event: Event | null;
  isOpen: boolean;
  onClose: () => void;
  currentUserDisplayName?: string;
}

const NOMAD_LOGO_URL = 'https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1';

export const ShareModal: React.FC<ShareModalProps> = ({ event, isOpen, onClose, currentUserDisplayName }) => {
  const [copied, setCopied] = useState(false);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);

  if (!event || !isOpen) return null;

  const shareUrl = `${window.location.origin}/events/${event.id}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(shareUrl)}`;

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Date TBD';
    try {
      return new Date(isoString).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return isoString;
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast.success('Event link copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `You're Invited: ${event.name}`,
          text: `Join me at ${event.name}! ${event.description ? event.description.slice(0, 100) + '...' : ''}`,
          url: shareUrl,
        });
      } catch (err) {
        console.log('Share canceled or failed', err);
      }
    } else {
      handleCopyLink();
    }
  };

  const shareText = encodeURIComponent(`Join me at ${event.name}! Details & tickets: ${shareUrl}`);

  const handleDownloadVisualCard = async () => {
    setIsGeneratingCard(true);
    const toastId = toast.loading('Generating event pass image...');

    try {
      const width = 1200;
      const height = 1150;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      if (!ctx) throw new Error('Canvas context unavailable');

      // 1. Dark Studio Background
      ctx.fillStyle = '#0A0A0A';
      ctx.fillRect(0, 0, width, height);

      // Subtle lime glowing accent at top-right
      const grad1 = ctx.createRadialGradient(900, 150, 20, 900, 150, 600);
      grad1.addColorStop(0, 'rgba(201, 255, 0, 0.12)');
      grad1.addColorStop(1, 'rgba(10, 10, 10, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      // Card frame
      const padding = 50;
      const cardX = padding;
      const cardY = padding;
      const cardWidth = width - padding * 2;
      const cardHeight = height - padding * 2;
      const radius = 32;

      // Card background
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardWidth, cardHeight, radius);
      ctx.fillStyle = '#141414';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#2A2A2A';
      ctx.stroke();
      ctx.restore();

      // Top Banner / Image section
      const bannerHeight = 500;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardWidth, bannerHeight, [radius, radius, 0, 0]);
      ctx.clip();

      if (event.imageUrl) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = event.imageUrl!;
          });
          
          const imgAspect = img.width / img.height;
          const targetAspect = cardWidth / bannerHeight;
          let drawW = cardWidth;
          let drawH = bannerHeight;
          let offX = cardX;
          let offY = cardY;

          if (imgAspect > targetAspect) {
            drawW = bannerHeight * imgAspect;
            offX = cardX - (drawW - cardWidth) / 2;
          } else {
            drawH = cardWidth / imgAspect;
            offY = cardY - (drawH - bannerHeight) / 2;
          }
          ctx.drawImage(img, offX, offY, drawW, drawH);
        } catch {
          const bannerGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardWidth, cardY + bannerHeight);
          bannerGrad.addColorStop(0, '#222222');
          bannerGrad.addColorStop(1, '#111111');
          ctx.fillStyle = bannerGrad;
          ctx.fillRect(cardX, cardY, cardWidth, bannerHeight);
        }
      } else {
        const bannerGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardWidth, cardY + bannerHeight);
        bannerGrad.addColorStop(0, '#262626');
        bannerGrad.addColorStop(1, '#121212');
        ctx.fillStyle = bannerGrad;
        ctx.fillRect(cardX, cardY, cardWidth, bannerHeight);
      }

      // Dark Overlay gradient on banner bottom
      const overlayGrad = ctx.createLinearGradient(cardX, cardY + bannerHeight - 250, cardX, cardY + bannerHeight);
      overlayGrad.addColorStop(0, 'rgba(20, 20, 20, 0)');
      overlayGrad.addColorStop(1, 'rgba(20, 20, 20, 1)');
      ctx.fillStyle = overlayGrad;
      ctx.fillRect(cardX, cardY + bannerHeight - 250, cardWidth, 250);
      ctx.restore();

      // Status Badge on Banner
      ctx.save();
      ctx.fillStyle = '#C9FF00';
      ctx.beginPath();
      ctx.roundRect(cardX + 35, cardY + 35, 150, 40, 20);
      ctx.fill();
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.fillText(event.status ? event.status.toUpperCase() : 'EVENT PASS', cardX + 110, cardY + 60);
      ctx.textAlign = 'left';
      ctx.restore();

      // Content Y baseline
      let currentY = cardY + bannerHeight + 45;

      // Event Title
      ctx.font = 'bold 44px sans-serif';
      ctx.fillStyle = '#FFFFFF';
      const maxTitleWidth = cardWidth - 80;
      
      const words = event.name.split(' ');
      let line = '';
      const lines = [];
      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxTitleWidth && n > 0) {
          lines.push(line);
          line = words[n] + ' ';
        } else {
          line = testLine;
        }
      }
      lines.push(line);

      for (let l = 0; l < Math.min(lines.length, 2); l++) {
        ctx.fillText(lines[l].trim(), cardX + 40, currentY);
        currentY += 52;
      }

      // Invited / Host info
      ctx.font = '18px sans-serif';
      ctx.fillStyle = '#A0A0A0';
      const hostText = currentUserDisplayName 
        ? `Invited by ${currentUserDisplayName}` 
        : (event.organizationName ? `Hosted by ${event.organizationName}` : 'Official Event Invitation');
      ctx.fillText(hostText, cardX + 40, currentY + 5);
      currentY += 40;

      // Divider
      ctx.strokeStyle = '#2A2A2A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cardX + 40, currentY);
      ctx.lineTo(cardX + cardWidth - 40, currentY);
      ctx.stroke();

      currentY += 40;

      // Date & Location Info (Left side)
      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = '#C9FF00';
      ctx.fillText('📅  DATE & TIME', cardX + 40, currentY);
      ctx.font = '22px sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(formatDate(event.startDate), cardX + 40, currentY + 32);

      if (event.locationAddress) {
        ctx.font = 'bold 18px sans-serif';
        ctx.fillStyle = '#C9FF00';
        ctx.fillText('📍  LOCATION', cardX + 40, currentY + 85);
        ctx.font = '22px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(event.locationAddress.slice(0, 36), cardX + 40, currentY + 117);
      }

      // QR Code Box (Right side)
      const qrSize = 180;
      const qrX = cardX + cardWidth - 40 - qrSize;
      const qrY = currentY - 15;

      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(qrX - 12, qrY - 12, qrSize + 24, qrSize + 24, 16);
      ctx.fill();

      try {
        const qrImg = new Image();
        qrImg.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          qrImg.onload = resolve;
          qrImg.onerror = reject;
          qrImg.src = qrCodeUrl;
        });
        ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
      } catch {
        ctx.fillStyle = '#000000';
        ctx.fillRect(qrX, qrY, qrSize, qrSize);
      }
      ctx.restore();

      // Scan instruction subtext
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = '#888888';
      ctx.textAlign = 'center';
      ctx.fillText('SCAN TO JOIN EVENT', qrX + qrSize / 2, qrY + qrSize + 28);
      ctx.textAlign = 'left';

      // Footer Branding with NOMAD Logo
      const footerY = cardY + cardHeight - 35;

      try {
        const logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          logoImg.onload = resolve;
          logoImg.onerror = reject;
          logoImg.src = NOMAD_LOGO_URL;
        });
        ctx.drawImage(logoImg, cardX + 40, footerY - 24, 32, 32);
      } catch {
        // Fallback: draw crisp geometric Nomad icon directly
        ctx.save();
        ctx.fillStyle = '#C9FF00';
        ctx.beginPath();
        ctx.arc(cardX + 54, footerY - 8, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('N', cardX + 54, footerY - 2);
        ctx.textAlign = 'left';
        ctx.restore();
      }

      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = '#C9FF00';
      ctx.fillText('NOMAD', cardX + 82, footerY - 2);

      // Trigger download
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `${event.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-invitation.png`;
      link.href = dataUrl;
      link.click();

      toast.dismiss(toastId);
      toast.success('Visual Event Pass downloaded!');
    } catch (err) {
      console.error('Failed to generate visual card', err);
      toast.dismiss(toastId);
      toast.error('Could not generate visual image. Shared link copied instead!');
      handleCopyLink();
    } finally {
      setIsGeneratingCard(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-[#141414] border border-[#2A2A2A] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]"
        >
          {/* Modal Header */}
          <div className="p-4 px-5 border-b border-[#2A2A2A] flex items-center justify-between bg-[#111]">
            <div className="flex items-center gap-2">
              <Share2 size={18} className="text-[#c9ff00]" />
              <h3 className="font-sans font-bold text-base text-white">Share Event Pass</h3>
            </div>
            <button
              onClick={onClose}
              className="text-zinc-400 hover:text-white p-1.5 hover:bg-zinc-800/60 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-5 overflow-y-auto space-y-5 flex-1">
            {/* Visual Card Preview */}
            <div className="relative rounded-2xl overflow-hidden border border-[#2A2A2A] bg-[#1A1A1A] shadow-xl group">
              <div className="h-44 bg-zinc-900 relative overflow-hidden">
                {event.imageUrl ? (
                  <img src={event.imageUrl} alt={event.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-[#c9ff00]/10 to-zinc-900 flex items-center justify-center">
                    <Sparkles className="text-[#c9ff00] opacity-40" size={32} />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1A1A] via-black/40 to-black/20" />
                
                {/* Nomad Brand Header Tag */}
                <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md border border-[#2A2A2A] text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow flex items-center gap-1.5">
                  <img src={NOMAD_LOGO_URL} alt="Nomad Logo" className="w-4 h-4 object-contain" />
                  <span className="text-[#c9ff00]">NOMAD PASS</span>
                </div>

                <div className="absolute top-3 right-3 bg-[#c9ff00] text-black text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full shadow">
                  {event.status || 'LIVE'}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3 -mt-4 relative z-10">
                <div>
                  <h4 className="text-lg font-bold font-sans text-white leading-tight line-clamp-1">{event.name}</h4>
                  <p className="text-xs text-zinc-400 mt-1 flex items-center gap-1.5">
                    <UserIcon size={12} className="text-[#c9ff00]" />
                    {currentUserDisplayName ? `Invited by ${currentUserDisplayName}` : (event.organizationName || 'Official Event')}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#2A2A2A]">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-300">
                    <Calendar size={13} className="text-[#c9ff00] shrink-0" />
                    <span className="truncate">{formatDate(event.startDate)}</span>
                  </div>
                  {event.locationAddress && (
                    <div className="flex items-center gap-1.5 text-xs text-zinc-300">
                      <MapPin size={13} className="text-[#c9ff00] shrink-0" />
                      <span className="truncate">{event.locationAddress}</span>
                    </div>
                  )}
                </div>

                {/* QR Code & Link preview */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/70 border border-[#2A2A2A]">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#c9ff00] tracking-wider flex items-center gap-1">
                      <img src={NOMAD_LOGO_URL} alt="Nomad" className="w-3 h-3 object-contain" />
                      <span>Scan to Join Event</span>
                    </span>
                    <p className="text-[11px] text-zinc-400 font-mono truncate max-w-[200px]">{shareUrl}</p>
                  </div>
                  <img src={qrCodeUrl} alt="QR Code" className="w-12 h-12 rounded-lg bg-white p-0.5 shrink-0 shadow-md" />
                </div>
              </div>
            </div>

            {/* Actions Section */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  onClick={handleDownloadVisualCard}
                  disabled={isGeneratingCard}
                  className="w-full bg-[#c9ff00] hover:bg-[#b1e500] text-black font-bold h-10 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow"
                >
                  <Download size={15} />
                  <span>{isGeneratingCard ? 'Generating...' : 'Download Card'}</span>
                </Button>

                <Button
                  onClick={handleCopyLink}
                  variant="secondary"
                  className="w-full h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-[#333] cursor-pointer"
                >
                  {copied ? <Check size={15} className="text-[#c9ff00]" /> : <Copy size={15} />}
                  <span>{copied ? 'Copied!' : 'Copy Link'}</span>
                </Button>
              </div>

              {/* Social Share Icon Row */}
              <div className="pt-1">
                <span className="text-[11px] font-medium text-zinc-400 block mb-2 uppercase tracking-wider">Quick Share</span>
                <div className="grid grid-cols-5 gap-2">
                  {/* X / Twitter */}
                  <a
                    href={`https://twitter.com/intent/tweet?text=${shareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Share on X"
                    className="h-11 rounded-xl bg-[#1A1A1A] hover:bg-black border border-[#2A2A2A] hover:border-[#c9ff00]/50 text-white flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                  </a>

                  {/* WhatsApp */}
                  <a
                    href={`https://api.whatsapp.com/send?text=${shareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Share on WhatsApp"
                    className="h-11 rounded-xl bg-[#1A1A1A] hover:bg-[#075E54]/40 border border-[#2A2A2A] hover:border-emerald-500/50 text-emerald-400 flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.119.555 4.109 1.525 5.835L0 24l6.326-1.492C8.006 23.468 9.948 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.85 0-3.606-.487-5.138-1.338l-.368-.204-3.753.885.908-3.66-.229-.378C2.52 15.753 2 13.927 2 12 2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/>
                    </svg>
                  </a>

                  {/* Telegram */}
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`Join me at ${event.name}!`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Share on Telegram"
                    className="h-11 rounded-xl bg-[#1A1A1A] hover:bg-[#0088cc]/30 border border-[#2A2A2A] hover:border-sky-400/50 text-sky-400 flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                      <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm5.562 8.161c-.18 1.897-.962 6.502-1.359 8.627-.168.9-.5 1.201-.82 1.23-.697.064-1.226-.461-1.901-.903-1.056-.692-1.653-1.123-2.678-1.799-1.185-.781-.417-1.21.258-1.911.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.139-5.062 3.345-.479.329-.913.489-1.302.481-.428-.008-1.252-.241-1.865-.44-.752-.244-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.831-2.529 6.998-3.015 3.333-1.386 4.025-1.627 4.476-1.635.099-.002.321.023.465.14.121.098.155.23.171.326.016.096.036.313.02.483z"/>
                    </svg>
                  </a>

                  {/* LinkedIn */}
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Share on LinkedIn"
                    className="h-11 rounded-xl bg-[#1A1A1A] hover:bg-[#0077b5]/30 border border-[#2A2A2A] hover:border-blue-400/50 text-blue-400 flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                    </svg>
                  </a>

                  {/* More options (Native Share or fallback) */}
                  <button
                    onClick={handleNativeShare}
                    title="More share options"
                    className="h-11 rounded-xl bg-[#1A1A1A] hover:bg-[#2A2A2A] border border-[#2A2A2A] text-zinc-300 hover:text-[#c9ff00] flex items-center justify-center transition-all cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <Share2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
