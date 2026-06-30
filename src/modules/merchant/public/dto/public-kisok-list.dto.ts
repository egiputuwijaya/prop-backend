export class PublicKioskListDto {
  id!: string;
  businessName!: string;
  description?: string;
  zone?: string;
  logoUrl?: string;

  openHour?: string;
  closeHour?: string;

  averageRating!: number;
  totalReviews!: number;
}
