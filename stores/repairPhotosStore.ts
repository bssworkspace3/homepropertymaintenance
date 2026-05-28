import { create } from 'zustand';

type RepairPhotosStore = {
  photosByRepairId: Record<string, string[]>;
  setPhotos: (repairId: string, photos: string[]) => void;
  addPhoto: (repairId: string, uri: string) => void;
  removePhoto: (repairId: string, idx: number) => void;
  clearPhotos: (repairId: string) => void;
};

export const useRepairPhotosStore = create<RepairPhotosStore>((set) => ({
  photosByRepairId: {},
  setPhotos: (repairId, photos) =>
    set(s => ({ photosByRepairId: { ...s.photosByRepairId, [repairId]: photos } })),
  addPhoto: (repairId, uri) =>
    set(s => ({
      photosByRepairId: {
        ...s.photosByRepairId,
        [repairId]: [...(s.photosByRepairId[repairId] ?? []), uri],
      },
    })),
  removePhoto: (repairId, idx) =>
    set(s => ({
      photosByRepairId: {
        ...s.photosByRepairId,
        [repairId]: (s.photosByRepairId[repairId] ?? []).filter((_, i) => i !== idx),
      },
    })),
  clearPhotos: (repairId) =>
    set(s => {
      const next = { ...s.photosByRepairId };
      delete next[repairId];
      return { photosByRepairId: next };
    }),
}));
