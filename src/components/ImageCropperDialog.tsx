import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { Area } from 'react-easy-crop';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { getCroppedImg } from '@/utils/cropImage';

interface ImageCropperDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  imageSrc: string | null;
  onCroppedImage: (blob: Blob) => void;
}

export function ImageCropperDialog({ isOpen, onOpenChange, imageSrc, onCroppedImage }: ImageCropperDialogProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const showCroppedImage = useCallback(async () => {
    if (imageSrc && croppedAreaPixels) {
      try {
        const croppedBlob = await getCroppedImg(
          imageSrc,
          croppedAreaPixels,
          rotation
        );
        if (croppedBlob) {
          onCroppedImage(croppedBlob);
          onOpenChange(false);
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, [imageSrc, croppedAreaPixels, rotation, onCroppedImage, onOpenChange]);

  const handleClose = useCallback(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setCroppedAreaPixels(null);
    onOpenChange(false);
  }, [onOpenChange]);

  if (!imageSrc) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] p-6">
        <DialogHeader>
          <DialogTitle>Обрезать аватар</DialogTitle>
        </DialogHeader>
        <div className="relative w-full h-80 bg-gray-100 dark:bg-gray-800 rounded-md overflow-hidden">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={1 / 1} // Square aspect ratio for avatars
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onRotationChange={setRotation}
            onCropComplete={onCropComplete}
            cropShape="round" // Make it round for avatars
            showGrid={false}
          />
        </div>
        <div className="space-y-4 mt-4">
          <div className="grid gap-2">
            <Label htmlFor="zoom-slider">Масштаб</Label>
            <Slider
              id="zoom-slider"
              min={1}
              max={3}
              step={0.1}
              value={[zoom]}
              onValueChange={(val) => setZoom(val[0])}
              className="w-full"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="rotation-slider">Поворот</Label>
            <Slider
              id="rotation-slider"
              min={0}
              max={360}
              step={1}
              value={[rotation]}
              onValueChange={(val) => setRotation(val[0])}
              className="w-full"
            />
          </div>
        </div>
        <DialogFooter className="mt-6">
          <Button variant="ghost" onClick={handleClose}>Отмена</Button>
          <Button onClick={showCroppedImage}>Применить</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}