import { create } from 'zustand';

export type PhotoCategory = 'home' | 'maintenance' | 'cars' | 'documents';

export type HomePhoto = {
  id: string;
  propertyId: string;
  category: PhotoCategory;
  url: string;
  filename: string;
  type: 'photo' | 'video';
  uploadedAt: string;
  source?: string;
};

type PhotoStore = {
  photos: HomePhoto[];
  addPhoto: (photo: Omit<HomePhoto, 'id' | 'uploadedAt'>) => void;
  deletePhoto: (id: string) => void;
  deletePhotos: (ids: string[]) => void;
  deleteAllInCategory: (propertyId: string, category: PhotoCategory) => void;
};

export const usePhotoStore = create<PhotoStore>((set) => ({
  photos: [],

  addPhoto: (photo) =>
    set((state) => ({
      photos: [
        ...state.photos,
        {
          ...photo,
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          uploadedAt: new Date().toISOString(),
        },
      ],
    })),

  deletePhoto: (id) =>
    set((state) => ({ photos: state.photos.filter((p) => p.id !== id) })),

  deletePhotos: (ids) =>
    set((state) => ({ photos: state.photos.filter((p) => !ids.includes(p.id)) })),

  deleteAllInCategory: (propertyId, category) =>
    set((state) => ({
      photos: state.photos.filter(
        (p) => !(p.propertyId === propertyId && p.category === category)
      ),
    })),
}));
