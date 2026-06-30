import { Injectable } from '@nestjs/common';

import { KioskApplication } from 'src/modules/merchant/merchants/entities/kiosk-application.entity';

@Injectable()
export class KioskTransformer {
  // =========================
  // LIST TRANSFORM
  // =========================
  toList(data: KioskApplication[]) {
    return data.map((item) => this.toCard(item));
  }

  // =========================
  // CARD / LIST ITEM
  // =========================
  toCard(app: KioskApplication) {
    return {
      id: app.id,
      created_at: app.created_at,
      updated_at: app.updated_at,

      businessName: app.businessName,
      slug: app.slug,
      businessDescription: app.businessDescription,

      products: this.parseProducts(app.products),

      openHour: app.openHour,
      closeHour: app.closeHour,

      facebook: app.facebook,
      instagram: app.instagram,
      tiktok: app.tiktok,

      logoUrl: app.logoUrl,

      productPhotos: this.transformPhotos(app.productPhotos),

      location: app.kiosk?.zone?.location?.name || '-',
      zone: app.kiosk?.zone?.name || '-',

      kiosk: {
        id: app.kiosk?.id,
        code: app.kiosk?.code,
        sequence: app.kiosk?.sequence,
        displayName: app.kiosk?.displayName,

        geometry: app.kiosk?.geometry || null,

        zone: app.kiosk?.zone
          ? {
              id: app.kiosk.zone.id,
              name: app.kiosk.zone.name,
              code: app.kiosk.zone.code,
              description: app.kiosk.zone.description,
            }
          : null,
      },

      averageRating: 0,
      totalReviews: 0,
    };
  }

  // =========================
  // DETAIL TRANSFORM
  // =========================
  toDetail(app: KioskApplication) {
    const kioskGeom = app.kiosk?.geometry as any;
    const zoneGeom = app.kiosk?.zone?.geom as any;

    const kioskCoord = kioskGeom?.coordinates?.[0]?.[0];
    const zoneCoord = zoneGeom?.coordinates?.[0]?.[0];

    return {
      id: app.id,
      created_at: app.created_at,
      updated_at: app.updated_at,

      businessName: app.businessName,
      slug: app.slug,
      businessDescription: app.businessDescription,

      products: this.parseProducts(app.products),

      openHour: app.openHour,
      closeHour: app.closeHour,

      facebook: app.facebook,
      instagram: app.instagram,
      tiktok: app.tiktok,

      logoUrl: app.logoUrl,

      ownerName: app.user?.name || null,
      phone: app.user?.phone || null,

      productPhotos: this.transformPhotos(app.productPhotos),

      pannellums:
        app.kiosk?.pannellums
          ?.slice()
          .sort((a, b) => a.order - b.order)
          .map((p) => ({
            id: p.id,
            filePath: p.filePath,
            label: p.label,
            order: p.order,
            haov: p.haov ?? 360,
            vaov: p.vaov ?? 180,
            voffset: p.voffset ?? 0,
          })) ?? [],

      kiosk: app.kiosk
        ? {
            id: app.kiosk.id,
            created_at: app.kiosk.created_at,
            updated_at: app.kiosk.updated_at,

            code: app.kiosk.code,
            sequence: app.kiosk.sequence,
            displayName: app.kiosk.displayName,
            status: app.kiosk.status,

            geometry: app.kiosk.geometry,

            coordinates: kioskCoord
              ? {
                  lat: Number(kioskCoord[1]),
                  lng: Number(kioskCoord[0]),
                }
              : null,

            zone: app.kiosk.zone
              ? {
                  id: app.kiosk.zone.id,
                  created_at: app.kiosk.zone.created_at,
                  updated_at: app.kiosk.zone.updated_at,

                  name: app.kiosk.zone.name,
                  code: app.kiosk.zone.code,
                  description: app.kiosk.zone.description,

                  geom: app.kiosk.zone.geom,

                  coordinates: zoneCoord
                    ? {
                        lat: Number(zoneCoord[1]),
                        lng: Number(zoneCoord[0]),
                      }
                    : null,

                  location: app.kiosk.zone.location || null,
                }
              : null,
          }
        : null,

      averageRating: 0,
      totalReviews: 0,
    };
  }

  // =========================
  // MAP TRANSFORM
  // =========================
  toMap(data: KioskApplication[]) {
    return data.map((app) => {
      const kioskGeom = app.kiosk?.geometry as any;
      const kioskCoord = kioskGeom?.coordinates?.[0]?.[0];

      return {
        kioskId: app.kiosk?.id,

        businessName: app.businessName,

        logoUrl: app.logoUrl,

        coordinates: kioskCoord
          ? {
              lat: Number(kioskCoord[1]),
              lng: Number(kioskCoord[0]),
            }
          : null,

        averageRating: 0,
        totalReviews: 0,
      };
    });
  }

  // =========================
  // PRIVATE HELPERS
  // =========================
  private parseProducts(products?: string | null) {
    if (!products) return [];

    return products
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  private transformPhotos(photos?: any[]) {
    if (!photos?.length) return [];

    return photos
      .sort((a, b) => a.order - b.order)
      .map((photo) => ({
        id: photo.id,
        filePath: photo.filePath,
        caption: photo.caption,
        order: photo.order,
      }));
  }
}
