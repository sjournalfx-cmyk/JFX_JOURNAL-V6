
'use client';

import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { uploadAvatar } from '@/lib/storage/media-storage-service';
import { useSupabase } from '@/lib/supabase/provider';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, Crown, Bot, Shield } from 'lucide-react';
import imageCompression from 'browser-image-compression';
import { UserProfile } from '@/lib/types';
import { ScrollArea } from './ui/scroll-area';

interface AvatarSelectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAvatarSelected: (url: string) => Promise<void>;
  currentAvatar: string;
  profile: UserProfile | null | undefined;
}

const freeAvatars = [
  'https://api.dicebear.com/7.x/bottts/svg?seed=1&backgroundColor=f1f5f9',
  'https://api.dicebear.com/7.x/bottts/svg?seed=2&backgroundColor=f1f5f9',
  'https://api.dicebear.com/7.x/bottts/svg?seed=3&backgroundColor=f1f5f9',
  'https://api.dicebear.com/7.x/bottts/svg?seed=4&backgroundColor=f1f5f9',
  'https://api.dicebear.com/7.x/bottts/svg?seed=5&backgroundColor=f1f5f9',
  'https://api.dicebear.com/7.x/bottts/svg?seed=6&backgroundColor=f1f5f9',
];

const proAvatars = [
  'https://api.dicebear.com/7.x/lorelei/svg?seed=1&backgroundColor=c7d2fe',
  'https://api.dicebear.com/7.x/lorelei/svg?seed=2&backgroundColor=c7d2fe',
  'https://api.dicebear.com/7.x/lorelei/svg?seed=3&backgroundColor=c7d2fe',
  'https://api.dicebear.com/7.x/adventurer/svg?seed=1&backgroundColor=c7d2fe',
  'https://api.dicebear.com/7.x/adventurer/svg?seed=2&backgroundColor=c7d2fe',
  'https://api.dicebear.com/7.x/adventurer/svg?seed=3&backgroundColor=c7d2fe',
];

const premiumAvatars = [
  'https://api.dicebear.com/8.x/bottts-neutral/svg?seed=1&backgroundColor=e9d5ff&primaryColor=a855f7,c026d3,d946ef&backgroundType=gradientLinear',
  'https://api.dicebear.com/8.x/bottts-neutral/svg?seed=2&backgroundColor=e9d5ff&primaryColor=a855f7,c026d3,d946ef&backgroundType=gradientLinear',
  'https://api.dicebear.com/8.x/thumbs/svg?seed=1&backgroundColor=e9d5ff,d8b4fe,c084fc&backgroundType=gradientLinear',
  'https://api.dicebear.com/8.x/identicon/svg?seed=1&backgroundColor=fefce8,fef9c3,fef08a&backgroundType=gradientLinear',
  'https://api.dicebear.com/8.x/identicon/svg?seed=2&backgroundColor=fefce8,fef9c3,fef08a&backgroundType=gradientLinear',
  'https://api.dicebear.com/8.x/identicon/svg?seed=3&backgroundColor=fefce8,fef9c3,fef08a&backgroundType=gradientLinear',
];


export default function AvatarSelectionDialog({ isOpen, onClose, onAvatarSelected, currentAvatar, profile }: AvatarSelectionDialogProps) {
  const [selectedAvatar, setSelectedAvatar] = useState(currentAvatar);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useSupabase();
  const { toast } = useToast();

  // Force userPlan to 'pro' to enable all avatar features
  const userPlan = 'pro';

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && user) {
      setIsUploading(true);
      try {
        const options = {
          maxSizeMB: 1,
          maxWidthOrHeight: 800,
          useWebWorker: true,
        };
        const compressedFile = await imageCompression(file, options);
        const avatarUrl = await uploadAvatar(user.id, compressedFile);
        setSelectedAvatar(avatarUrl);
        toast({ title: 'Upload Successful', description: 'Your new avatar is ready.' });
      } catch (error) {
        toast({ variant: 'destructive', title: 'Upload Failed', description: 'Could not upload your avatar. Please try again.' });
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleSave = async () => {
    if (selectedAvatar) {
      await onAvatarSelected(selectedAvatar);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Choose Your Avatar</DialogTitle>
          <DialogDescription>
            Select a preset avatar or upload your own.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh]">
          <div className="py-4 pr-4 space-y-6">

            {/* Free Avatars */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                <Bot className="h-4 w-4" /> Journaler Bots
              </h3>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-4">
                {freeAvatars.map(avatar => (
                  <div
                    key={avatar}
                    className={cn(
                      'rounded-full p-1 border-2 cursor-pointer transition-all aspect-square flex items-center justify-center',
                      selectedAvatar === avatar ? 'border-primary' : 'border-transparent hover:border-primary/50'
                    )}
                    onClick={() => setSelectedAvatar(avatar)}
                  >
                    <Image src={avatar} alt="Free Avatar" width={80} height={80} className="rounded-full bg-muted" />
                  </div>
                ))}
              </div>
            </div>

            {/* Pro Avatars */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                <Shield className="h-4 w-4" /> AI Analysts
              </h3>
              <div className={cn("grid grid-cols-4 sm:grid-cols-6 gap-4")}>
                {proAvatars.map(avatar => (
                  <div
                    key={avatar}
                    className={cn(
                      'rounded-full p-1 border-2 cursor-pointer transition-all aspect-square flex items-center justify-center',
                      selectedAvatar === avatar ? 'border-primary' : 'border-transparent hover:border-primary/50'
                    )}
                    onClick={() => setSelectedAvatar(avatar)}
                  >
                    <Image src={avatar} alt="Pro Avatar" width={80} height={80} className="rounded-full bg-muted" />
                  </div>
                ))}
              </div>
            </div>

            {/* Premium Avatars */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                <Crown className="h-4 w-4" /> Elite AI Masters
              </h3>
              <div className={cn("grid grid-cols-4 sm:grid-cols-6 gap-4")}>
                {premiumAvatars.map(avatar => (
                  <div
                    key={avatar}
                    className={cn(
                      'rounded-full p-1 border-2 cursor-pointer transition-all aspect-square flex items-center justify-center',
                      selectedAvatar === avatar ? 'border-primary' : 'border-transparent hover:border-primary/50'
                    )}
                    onClick={() => setSelectedAvatar(avatar)}
                  >
                    <Image src={avatar} alt="Premium Avatar" width={80} height={80} className="rounded-full bg-muted" />
                  </div>
                ))}
              </div>
            </div>

            {/* Custom Upload */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2">
                Custom Upload
              </h3>
              <div className={cn("flex items-center space-x-4")}>
                <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                  {selectedAvatar && ![...freeAvatars, ...proAvatars, ...premiumAvatars].includes(selectedAvatar) ? (
                    <Image src={selectedAvatar} alt="Selected Avatar" width={80} height={80} className="object-cover w-full h-full" />
                  ) : (
                    <Upload className="h-8 w-8 text-muted-foreground" />
                  )}
                </div>
                <Button variant="outline" onClick={handleUploadClick} disabled={isUploading}>
                  {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                  Upload Image
                </Button>
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleFileSelect}
                  accept="image/png, image/jpeg, image/gif"
                />
              </div>
            </div>

          </div>
        </ScrollArea>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={isUploading || selectedAvatar === currentAvatar}>
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
