import { create } from 'zustand';

type BillPhotosStore = {
  photosByBillId: Record<string, string[]>;
  setPhotos: (billId: string, photos: string[]) => void;
  addPhoto: (billId: string, uri: string) => void;
  removePhoto: (billId: string, idx: number) => void;
  clearPhotos: (billId: string) => void;
};

export const useBillPhotosStore = create<BillPhotosStore>((set) => ({
  photosByBillId: {},
  setPhotos: (billId, photos) =>
    set(s => ({ photosByBillId: { ...s.photosByBillId, [billId]: photos } })),
  addPhoto: (billId, uri) =>
    set(s => ({
      photosByBillId: {
        ...s.photosByBillId,
        [billId]: [...(s.photosByBillId[billId] ?? []), uri],
      },
    })),
  removePhoto: (billId, idx) =>
    set(s => ({
      photosByBillId: {
        ...s.photosByBillId,
        [billId]: (s.photosByBillId[billId] ?? []).filter((_, i) => i !== idx),
      },
    })),
  clearPhotos: (billId) =>
    set(s => {
      const next = { ...s.photosByBillId };
      delete next[billId];
      return { photosByBillId: next };
    }),
}));
