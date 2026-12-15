export interface PublicSeries {
  id: string;
  title: string;
  slug: string;
  description?: string;
  videoIds: string[];
  isPublished: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}
