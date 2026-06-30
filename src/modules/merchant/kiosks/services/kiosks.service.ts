import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';

import { Location } from '../entities/location.entity';
import { Zone } from '../entities/zone.entity';
import { Kiosk } from '../entities/kiosk.entity';
import { UpdateLocationDto } from '../dto/update-location.dto';
import { ZoneCategory } from '../entities/zone-category.entity';
import { UpdateZoneCategoryDto } from '../dto/update-zone-category.dto';
import { ZoneCategoryRule } from '../entities/zone-category-rule.entity';
import { CreateKioskDto } from '../dto/create-kiosk.dto';
import { UpdateKioskByAdminDto } from '../dto/update-kiosk.dto';
import { CreateManyKioskDto } from '../dto/create-many-kiosk.dto';
import { KioskStatus } from 'src/common/enums/merchant/kiosk-status.enum';
import { CreateZoneCategoryDto } from '../dto/create-zone-category.dto';

type ZoneByCategoryResponse = {
  id: string;
  name: string;
  code: string;
  locationName?: string;
  area: number;
  totalKios: number;
  availableKios: number;
  geojson: any;
};

@Injectable()
export class KiosksService {
  constructor(
    @InjectRepository(Location)
    private locationRepository: Repository<Location>,

    @InjectRepository(Zone)
    private zoneRepository: Repository<Zone>,

    @InjectRepository(Kiosk)
    private kioskRepository: Repository<Kiosk>,

    @InjectRepository(ZoneCategory)
    private readonly zoneCategoryRepo: Repository<ZoneCategory>,

    @InjectRepository(Zone)
    private readonly zoneCategoryRuleRepo: Repository<ZoneCategoryRule>,

    private dataSource: DataSource,
  ) {}

  // ================= HELPER =================
  // Fungsi helper untuk mengubah satuan meter menjadi derajat (latitude & longitude)
  // Digunakan karena PostGIS bekerja dalam derajat, sedangkan ukuran kios dalam meter
  private meterToDegree(meter: number, lat: number) {
    const latDegree = meter / 110540;
    const lngDegree = meter / (111320 * Math.cos((lat * Math.PI) / 180));

    return { latDegree, lngDegree };
  }

  // ================= LOCATION =================

  // ====================
  // MEMBUAT LOKASI
  // ====================
  async createLocation(dto: any) {
    const polygonWKT = `POLYGON((${dto.coordinates
      .map((c) => `${c[0]} ${c[1]}`)
      .join(',')}))`;

    const valid = await this.locationRepository.query(
      `
    SELECT ST_IsValid(ST_GeomFromText($1, 4326)) as valid
  `,
      [polygonWKT],
    );

    if (!valid[0].valid) {
      throw new BadRequestException('Polygon tidak valid');
    }

    const overlap = await this.locationRepository.query(
      `
    SELECT EXISTS (
      SELECT 1 FROM locations
      WHERE ST_Intersects(
        geom,
        ST_GeomFromText($1, 4326)
      )
    ) as exists
  `,
      [polygonWKT],
    );

    if (overlap[0].exists) {
      throw new BadRequestException('Lokasi tidak boleh tumpang tindih');
    }

    return this.locationRepository.save({
      name: dto.name,
      description: dto.description,
      geom: () => `ST_GeomFromText('${polygonWKT}', 4326)`,
    });
  }

  // ====================
  // MENGAMBIL SEMUA LOKASI
  // ====================
  async getLocations() {
    return this.locationRepository.find();
  }

  // ====================
  // MENGAMBIL DETAIL LOKASI BERDASARKAN LOKASI
  // ====================
  // Mengambil detail satu lokasi berdasarkan ID
  async getLocationDetail(id: string) {
    return this.locationRepository.findOneBy({ id });
  }

  // ====================
  // MENGAMBIL LOKASI DALAM FORMAT GEOJSON (UNTUK MAP)
  // ====================
  async getLocationGeoJSON(id: string) {
    return this.locationRepository.query(
      `
      SELECT jsonb_build_object(
        'type', 'Feature',
        'geometry', ST_AsGeoJSON(geom)::jsonb,
        'properties', jsonb_build_object(
          'id', id,
          'name', name,
          'description', description

        )
      ) as geojson
      FROM locations
      WHERE id = $1
    `,
      [id],
    );
  }

  // ====================
  // UPDATE LOKASI
  // ====================
  async updateLocation(id: string, dto: UpdateLocationDto) {
    const location = await this.locationRepository.findOne({
      where: { id },
    });

    if (!location) {
      throw new Error('Location tidak ditemukan');
    }

    let geomUpdate: any = {};
    let polygonWKT: string | null = null;

    if (dto.coordinates && dto.coordinates.length >= 3) {
      const coords = [...dto.coordinates];

      const first = coords[0];
      const last = coords[coords.length - 1];

      if (first[0] !== last[0] || first[1] !== last[1]) {
        coords.push(first);
      }

      polygonWKT = `POLYGON((${coords
        .map((c) => `${c[0]} ${c[1]}`)
        .join(',')}))`;

      const valid = await this.locationRepository.query(
        `
      SELECT ST_IsValid(ST_GeomFromText($1, 4326)) as valid
    `,
        [polygonWKT],
      );

      if (!valid[0].valid) {
        throw new Error('Polygon tidak valid');
      }

      geomUpdate = {
        geom: () => `ST_GeomFromText('${polygonWKT}', 4326)`,
      };
    }

    // ================= VALIDASI ZONA =================
    if (polygonWKT) {
      const invalidZones = await this.locationRepository.query(
        `
  SELECT 
    id,
    name,
    jsonb_build_object(
      'type', 'Feature',
      'geometry', ST_AsGeoJSON(geom)::jsonb,
      'properties', jsonb_build_object(
        'id', id,
        'name', name
      )
    ) as geojson
  FROM zones
  WHERE "locationId" = $2
  AND NOT ST_CoveredBy(
    geom,
    ST_GeomFromText($1, 4326)
  )
`,
        [polygonWKT, id],
      );

      if (invalidZones.length > 0 && !dto.force) {
        throw new BadRequestException({
          statusCode: 400,
          error: 'INVALID_ZONES',
          invalidZones,
        });
      }
    }

    // 🔥 UPDATE DATA
    await this.locationRepository.update(id, {
      ...(dto.name && { name: dto.name }),
      ...(dto.description && { description: dto.description }),
      ...geomUpdate,
    });

    return {
      message: 'Location berhasil diupdate',
    };
  }

  // ====================
  // MENGAMBIL LOKASI DALAM FORMAT GEOJSON (UNTUK MAP)
  // ====================
  async getLocationsGeoJSON() {
    const raw = await this.locationRepository
      .createQueryBuilder('location')
      .select([
        'location.id AS id',
        'location.name AS name',
        'location.description AS description',
        'ST_AsGeoJSON(location.geom) AS geojson',
      ])
      .getRawMany();

    return raw.map((loc) => ({
      id: loc.id,
      name: loc.name,
      description: loc.description,
      geojson: JSON.parse(loc.geojson),
    }));
  }

  // ====================
  // MENGHAPUS LOKASI
  // ====================
  async deleteLocation(id: string) {
    await this.locationRepository.delete(id);
    return { message: 'deleted' };
  }

  // ================= ZONE =================
  // ====================
  // MEMBUAT ZONA
  // ====================
  async createZone(dto: any) {
    return await this.dataSource.transaction(async (manager) => {
      // ================= FIX 1: AUTO CLOSE POLYGON =================
      const coords = [...dto.coordinates];

      if (
        coords.length &&
        (coords[0][0] !== coords[coords.length - 1][0] ||
          coords[0][1] !== coords[coords.length - 1][1])
      ) {
        coords.push(coords[0]);
      }

      if (coords.length < 4) {
        throw new BadRequestException('Polygon minimal 3 titik');
      }

      const polygonWKT = `POLYGON((${coords
        .map((c) => `${c[0]} ${c[1]}`)
        .join(',')}))`;

      // ================= FIX 2: VALIDASI HARUS DI DALAM LOCATION =================
      const inside = await manager.query(
        `
      SELECT ST_CoveredBy(
        ST_GeomFromText($1, 4326),
        l.geom
      ) as inside
      FROM locations l
      WHERE l.id = $2
      `,
        [polygonWKT, dto.locationId],
      );

      if (!inside[0]?.inside) {
        throw new BadRequestException('Zona harus berada di dalam lokasi');
      }

      // ================= FIX 3: OVERLAP =================
      const overlap = await manager.query(
        `
      SELECT id FROM zones
      WHERE "locationId" = $2
      AND ST_Overlaps(
        geom,
        ST_GeomFromText($1, 4326)
      )
      LIMIT 1
      `,
        [polygonWKT, dto.locationId],
      );

      if (overlap.length > 0) {
        throw new BadRequestException('Zona tidak boleh tumpang tindih');
      }

      // ================= FIX 4: NAMA =================
      const cleanedName = dto.name.trim();
      const normalizedName = cleanedName.toLowerCase();

      const duplicate = await manager
        .getRepository(Zone)
        .createQueryBuilder('zone')
        .where('zone.location.id = :locationId', {
          locationId: dto.locationId,
        })
        .andWhere('LOWER(zone.name) = :name', {
          name: normalizedName,
        })
        .getOne();

      if (duplicate) {
        throw new BadRequestException(
          'Nama zona sudah digunakan di lokasi ini',
        );
      }

      if (!dto.code) {
        throw new BadRequestException('Kode zona wajib diisi');
      }

      const code = dto.code.toUpperCase();

      if (!/^[A-Z]{1,3}$/.test(code)) {
        throw new BadRequestException('Kode harus 1-3 huruf kapital');
      }

      const existingCode = await manager.getRepository(Zone).findOne({
        where: { code },
      });

      if (existingCode) {
        throw new BadRequestException('Kode zona sudah digunakan');
      }

      // ================= SAVE =================
      const zone = await manager.getRepository(Zone).save({
        name: cleanedName,
        code: dto.code,
        description: dto.description,
        location: { id: dto.locationId },
        geom: () => `ST_GeomFromText('${polygonWKT}', 4326)`,
      });

      // ================= CATEGORY =================
      if (dto.categoryIds && dto.categoryIds.length > 0) {
        const categories = await manager.getRepository(ZoneCategory).findBy({
          id: In(dto.categoryIds),
        });

        if (categories.length !== dto.categoryIds.length) {
          throw new BadRequestException('Ada category yang tidak valid');
        }

        const rules = dto.categoryIds.map((categoryId) => ({
          zone: { id: zone.id },
          category: { id: categoryId },
        }));

        await manager.getRepository(ZoneCategoryRule).save(rules);
      }
      return zone;
    });
  }

  // ====================
  // MENGAMBIL SEMUA ZONA
  // ====================
  // async getZones() {
  //   const zones = await this.zoneRepository.find({
  //     relations: {
  //       location: true,

  //       rules: {
  //         category: true,
  //       },
  //     },
  //   });

  //   return zones.map((zone) => ({
  //     id: zone.id,
  //     name: zone.name,
  //     description: zone.description,
  //     locationId: zone.location?.id,

  //     categories: zone.rules?.map((rule) => ({
  //       id: rule.category.id,
  //       name: rule.category.name,
  //     })),
  //   }));
  // }
  async getZones() {
    const zones = await this.zoneRepository
      .createQueryBuilder('zone')
      .leftJoinAndSelect('zone.location', 'location')
      .leftJoinAndSelect('zone.rules', 'rules')
      .leftJoinAndSelect('rules.category', 'category')
      .loadRelationCountAndMap('zone.kiosksCount', 'zone.kiosks')
      .getMany();

    return zones.map((zone) => ({
      id: zone.id,
      name: zone.name,
      description: zone.description,
      locationId: zone.location?.id,

      categories: zone.rules?.map((rule) => ({
        id: rule.category.id,
        name: rule.category.name,
      })),
      // Mengakali frontend yang membaca .length dengan membuat array kosong sepanjang jumlah kios
      kiosks: new Array((zone as any).kiosksCount || 0).fill(null),
    }));
  }

  // ====================
  // MENGAMBIL SEMUA ZONA PER ID
  // ====================
  async getZoneGeoJson(id: string) {
    return this.zoneRepository.query(
      `
    SELECT jsonb_build_object(
  'type', 'Feature',
  'geometry', ST_AsGeoJSON(geom)::jsonb,
  'properties', jsonb_build_object(
    'id', id,
    'name', name,
    'code', code,
    'description', description,
    'locationId', "locationId",
    'categoryIds', (
      SELECT COALESCE(json_agg(zcr."categoryId"), '[]'::json)
      FROM zone_category_rules zcr
      WHERE zcr."zoneId" = zones.id
    )
  )
) as geojson
FROM zones
WHERE id = $1
    `,
      [id],
    );
  }
  // ====================
  // MENGAMBIL DETAIL SATU ZONA BERDASARKAN ID
  // ====================
  async getZoneDetail(id: string) {
    const zone = await this.zoneRepository.findOne({
      where: { id },
      relations: {
        rules: {
          category: true,
        },
      },
    });

    if (!zone) {
      throw new NotFoundException('Zone not found');
    }

    return {
      id: zone.id,
      name: zone.name,
      description: zone.description,
      categories: zone.rules.map((rule) => ({
        id: rule.category.id,
        name: rule.category.name,
      })),
    };
  }

  // ====================
  // MENGAMBIL SEMUA ZONA DALAM SATU LOKASI (BELUM DIGUNAKAN)
  // ====================
  async getZoneByLocation(locationId: string) {
    return this.zoneRepository.query(
      `
    SELECT jsonb_build_object(
      'type','FeatureCollection',
      'features', COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'type','Feature',
            'geometry', ST_AsGeoJSON(geom)::jsonb,
            'properties', jsonb_build_object(
              'id', id,
              'name', name,
              'description', description,
              'category', (
                SELECT zc.name
                FROM zone_category_rules zcr
                JOIN zone_categories zc 
                  ON zc.id = zcr."categoryId"
                WHERE zcr."zoneId" = zones.id
                LIMIT 1
              )
            )
          )
        ), '[]'::jsonb
      )
    ) as geojson
    FROM zones
    WHERE "locationId" = $1
    `,
      [locationId],
    );
  }

  // ====================
  // MENGAMBIL SEMUA ZONA (GEOJSON)
  // ====================
  async getZonesGeoJSON() {
    const result = await this.zoneRepository.query(`
    SELECT jsonb_build_object(
      'type','FeatureCollection',
      'features', COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'type','Feature',
            'geometry', ST_AsGeoJSON(geom)::jsonb,
            'properties', jsonb_build_object(
              'id', id,
              'name', name,
              'description', description
            )
          )
        ), '[]'::jsonb
      )
    ) as geojson
    FROM zones
  `);

    return result[0]?.geojson;
  }

  // ====================
  // MENGAMBIL SEMUA ZONA DALAM SATU LOKASI (GEOJSON)
  // ====================
  async getZonesByLocation(locationId: string) {
    const result = await this.zoneRepository.query(
      `
    SELECT jsonb_build_object(
      'type','FeatureCollection',
      'features', COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'type','Feature',
            'geometry', ST_AsGeoJSON(geom)::jsonb,
            'properties', jsonb_build_object(
              'id', id,
              'name', name,
              'description', description,
              'category', (
                SELECT zc.name
                FROM zone_category_rules zcr
                JOIN zone_categories zc 
                  ON zc.id = zcr."categoryId"
                WHERE zcr."zoneId" = zones.id
                LIMIT 1
              )
            )
          )
        ), '[]'::jsonb
      )
    ) as geojson
    FROM zones
    WHERE "locationId" = $1
    `,
      [locationId],
    );

    return result[0]?.geojson;
  }

  // ====================
  // MENGAMBIL LIST SEMUA ZONA DALAM SATU LOKASI
  // ===================
  async getZonesListByLocation(locationId: string) {
    return this.zoneRepository.find({
      where: { location: { id: locationId } },
      select: {
        id: true,
        name: true,
      },
    });
  }
  // ====================
  // MENGHAPUS ZONA
  // ====================
  async deleteZone(id: string) {
    return this.zoneRepository.delete(id);
  }

  // ====================
  // MENGUPDATE ZONA
  // ====================
  async updateZone(id: string, dto: any) {
    const zone = await this.zoneRepository.findOne({
      where: { id },
    });

    if (!zone) {
      throw new NotFoundException('Zone not found');
    }

    if (dto.code && dto.code !== zone.code) {
      throw new BadRequestException('Zone code cannot be changed');
    }

    let polygonWKT: string | null = null;

    // ================= BUILD POLYGON =================
    if (dto.coordinates && dto.coordinates.length >= 3) {
      const coords = [...dto.coordinates];

      if (
        coords[0][0] !== coords[coords.length - 1][0] ||
        coords[0][1] !== coords[coords.length - 1][1]
      ) {
        coords.push(coords[0]);
      }

      polygonWKT = `POLYGON((${coords
        .map((c) => `${c[0]} ${c[1]}`)
        .join(',')}))`;

      // ================= VALIDASI OVERLAP =================
      const overlap = await this.zoneRepository.query(
        `
      SELECT id FROM zones
      WHERE "locationId" = $2
      AND id != $3
      AND ST_Overlaps(
        geom,
        ST_GeomFromText($1, 4326)
      )
      LIMIT 1
      `,
        [polygonWKT, dto.locationId, id],
      );

      if (overlap.length > 0) {
        throw new BadRequestException('Zona tidak boleh tumpang tindih');
      }

      // ================= UPDATE DENGAN GEOMETRY =================
      return this.zoneRepository.query(
        `
      UPDATE zones
      SET name = $2,
          description = $3,
          geom = ST_GeomFromText($1, 4326)
      WHERE id = $4
      `,
        [polygonWKT, dto.name, dto.description, id],
      );
    }

    // ================= UPDATE TANPA GEOMETRY =================
    return this.zoneRepository.update(id, {
      name: dto.name,
      description: dto.description,
    });
  }

  // ====================
  // MENGAMBIL ZONA BERDASRKAN PADA KATEGORI
  // ====================
  // async getZonesByCategory(categoryId: string) {
  //   const zones = await this.zoneRepository
  //     .createQueryBuilder('zone')
  //     .leftJoin('zone.location', 'location')
  //     .leftJoin('zone.rules', 'rules')
  //     .leftJoin('zone.kiosks', 'kiosk')
  //     .where('rules.categoryId = :categoryId', { categoryId })
  //     .select([
  //       'zone.id as id',
  //       'zone.name as name',
  //       'zone.code as code',
  //       'location.name as "locationName"',
  //     ])

  //     .addSelect('ST_AsGeoJSON(zone.geom)::json', 'geometry')
  //     .addSelect('COUNT(kiosk.id)', 'totalKios')
  //     .addSelect(
  //       `COUNT(CASE WHEN kiosk.displayName IS NULL THEN 1 END)`,
  //       'availableKios',
  //     )
  //     .groupBy('zone.id')
  //     .addGroupBy('location.name')
  //     .getRawMany();

  //   return zones.map((z) => ({
  //     id: z.id,
  //     name: z.name,
  //     code: z.code,
  //     locationName: z.locationName,
  //     geometry: z.geometry,
  //     area: 0,

  //     totalKios: Number(z.totalKios),
  //     availableKios: Number(z.availableKios),
  //   }));
  // }

  // ====================
  // MENGAMBIL ZONA BERDASARKAN PADA KATEGORI
  // ====================
  async getZonesByCategory(categoryId: string) {
    try {
      const zones = await this.zoneRepository
        .createQueryBuilder('zone')

        // ====================
        // RELATION
        // ====================
        .leftJoin('zone.location', 'location')
        .leftJoin('zone.rules', 'rules')
        .leftJoin('zone.kiosks', 'kiosk')

        // ====================
        // FILTER CATEGORY
        // ====================
        .where('rules.categoryId = :categoryId', {
          categoryId,
        })

        // ====================
        // SELECT ZONE
        // ====================
        .select([
          'zone.id as id',

          'zone.name as name',

          'zone.code as code',

          // ====================
          // LOCATION
          // ====================
          'location.id as "locationId"',

          'location.name as "locationName"',

          // ====================
          // LOCATION GEOMETRY
          // ====================
          'ST_AsGeoJSON(location.geom)::json as "locationGeometry"',

          // ====================
          // LOCATION CENTER
          // ====================
          'ST_Y(ST_Centroid(location.geom)) as "locationLatitude"',

          'ST_X(ST_Centroid(location.geom)) as "locationLongitude"',
        ])

        // ====================
        // ZONE GEOMETRY
        // ====================
        .addSelect('ST_AsGeoJSON(zone.geom)::json', 'geometry')

        // ====================
        // TOTAL KIOS
        // ====================
        .addSelect('COUNT(kiosk.id)', 'totalKios')

        // ====================
        // AVAILABLE KIOS
        // ====================
        .addSelect(
          `
          COUNT(
            CASE
              WHEN kiosk.displayName IS NULL
              THEN 1
            END
          )
        `,
          'availableKios',
        )

        // ====================
        // GROUP BY
        // ====================
        .groupBy('zone.id')

        .addGroupBy('zone.name')

        .addGroupBy('zone.code')

        .addGroupBy('location.id')

        .addGroupBy('location.name')

        .addGroupBy('location.geom')

        // ====================
        // EXECUTE
        // ====================
        .getRawMany();

      // ====================
      // RESPONSE
      // ====================
      return zones.map((z) => ({
        id: z.id,

        name: z.name,

        code: z.code,

        // ====================
        // LOCATION
        // ====================
        location: {
          id: z.locationId,

          name: z.locationName,

          // ====================
          // LOCATION POLYGON
          // ====================
          geometry: z.locationGeometry,

          // ====================
          // LOCATION CENTER
          // ====================
          latitude:
            z.locationLatitude !== null ? Number(z.locationLatitude) : null,

          longitude:
            z.locationLongitude !== null ? Number(z.locationLongitude) : null,
        },

        // ====================
        // ZONE GEOMETRY
        // ====================
        geometry: z.geometry,

        // ====================
        // OPTIONAL
        // ====================
        area: 0,

        // ====================
        // STATS
        // ====================
        totalKios: Number(z.totalKios),

        availableKios: Number(z.availableKios),
      }));
    } catch (error: any) {
      console.error('❌ Gagal mengambil zona berdasarkan kategori:', error);

      throw new BadRequestException(
        error?.message || 'Gagal mengambil data zona',
      );
    }
  }

  // =========================
  // CREATE CATEGORY ZONA
  // =========================
  async createZoneCategory(dto: CreateZoneCategoryDto) {
    const existing = await this.zoneCategoryRepo.findOne({
      where: { name: dto.name },
    });

    if (existing) {
      throw new BadRequestException('Category already exists');
    }

    const category = this.zoneCategoryRepo.create(dto);
    return this.zoneCategoryRepo.save(category);
  }

  // =========================
  // GET ALL CATEGORY ZONA
  // =========================
  async getZoneCategories() {
    return this.zoneCategoryRepo.find({
      order: { created_at: 'DESC' },
    });
  }

  // =========================
  // GET ONE CATEGORY ZONA
  // =========================
  async getZoneCategory(id: string) {
    const category = await this.zoneCategoryRepo.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  // =========================
  // UPDATE CATEGORY ZONA
  // =========================
  async updateZoneCategory(id: string, dto: UpdateZoneCategoryDto) {
    const category = await this.getZoneCategory(id);

    if (dto.name && dto.name !== category.name) {
      const existing = await this.zoneCategoryRepo.findOne({
        where: { name: dto.name },
      });

      if (existing) {
        throw new BadRequestException('Category name already used');
      }
    }

    Object.assign(category, dto);

    return this.zoneCategoryRepo.save(category);
  }

  // =========================
  // DELETE CATEGORY ZONA
  // =========================
  async deleteZoneCategory(id: string) {
    const category = await this.getZoneCategory(id);

    return this.zoneCategoryRepo.remove(category);
  }

  // ================= KIOSKS =================
  // ====================
  // MEMBUAT KIOS
  // ====================
  async create(dto: CreateKioskDto) {
    const zone = await this.zoneRepository.findOne({
      where: { id: dto.zoneId },
    });

    if (!zone) {
      throw new NotFoundException('Zone not found');
    }

    const geometry = () => `
    ST_SetSRID(
      ST_GeomFromGeoJSON(
        '{"type":"Polygon","coordinates":[${JSON.stringify(dto.coordinates)}]}'
      ),
      4326
    )
  `;

    const polygonGeoJSON = {
      type: 'Polygon',
      coordinates: [dto.coordinates],
    };

    console.log('GEOMETRY VALIDATE:', JSON.stringify(polygonGeoJSON));

    await this.validateKioskGeometry(polygonGeoJSON, dto.zoneId);

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.kioskRepository.manager.transaction(
          async (manager) => {
            const kioskRepo = manager.getRepository(Kiosk);

            const lastKiosk = await kioskRepo.findOne({
              where: { zone: { id: dto.zoneId } },
              order: { sequence: 'DESC' },
            });

            const nextSequence = lastKiosk ? lastKiosk.sequence + 1 : 1;

            const zoneCode = (zone as any).code ?? zone.name ?? 'Z';

            const code = `${zoneCode}${nextSequence}`;

            const result = await kioskRepo
              .createQueryBuilder()
              .insert()
              .into('kiosks')
              .values({
                zone: { id: dto.zoneId },
                geometry: () => geometry(),
                sequence: nextSequence,
                code: code,
              })
              .returning('*')
              .execute();

            return result.raw[0];
          },
        );
      } catch (error) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === '23505'
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new Error('Failed to create kiosk after multiple attempts');
  }

  // ====================
  // MENCARI SEMUA KIOS
  // ====================
  async findAll() {
    return this.kioskRepository.find({
      relations: {
        zone: {
          location: true,
        },
      },
      order: { created_at: 'DESC' },
    });
  }

  // ====================
  // MENCARI SATU KIOS BERDASARKAN ID
  // ====================
  async findOne(id: string) {
    const result = await this.kioskRepository.query(
      `
    SELECT 
      k.id,
      k.code,
      k."displayName",
      k.status,
      k.zone_id,
      ST_AsGeoJSON(k.geometry)::json AS geometry
    FROM kiosks k
    WHERE k.id = $1
    `,
      [id],
    );

    const kiosk = result[0];

    if (!kiosk) {
      throw new NotFoundException('Kiosk not found');
    }

    return {
      id: kiosk.id,
      code: kiosk.code,
      displayName: kiosk.displayName,
      name: kiosk.displayName || kiosk.code,
      status: kiosk.status,
      geometry: kiosk.geometry,
      zone: {
        id: kiosk.zone_id,
      },
    };
  }

  // ====================
  // UPDATE KIOS
  // ====================
  async update(id: string, dto: UpdateKioskByAdminDto) {
    const kiosk = await this.kioskRepository.findOne({
      where: { id },
      relations: {
        zone: true,
      },
    });

    if (!kiosk) {
      throw new NotFoundException('Kiosk not found');
    }

    if (dto.coordinates) {
      const coords = [...dto.coordinates];
      if (
        coords.length &&
        (coords[0][0] !== coords[coords.length - 1][0] ||
          coords[0][1] !== coords[coords.length - 1][1])
      ) {
        coords.push(coords[0]);
      }

      const geoJson = {
        type: 'Polygon',
        coordinates: [coords],
      };

      await this.validateKioskInsideZone(geoJson, kiosk.zone.id);
      await this.validateNoOverlapUpdate(geoJson, kiosk.zone.id, id);

      kiosk.geometry = () => `
      ST_SetSRID(
        ST_GeomFromGeoJSON('${JSON.stringify(geoJson)}'),
        4326
      )
    `;
    }

    // GANTI name → displayName
    if (dto.displayName !== undefined) {
      kiosk.displayName = dto.displayName;
    }

    return this.kioskRepository
      .createQueryBuilder()
      .update('kiosks')
      .set({
        displayName: kiosk.displayName,
        geometry: kiosk.geometry,
      })
      .where('id = :id', { id })
      .returning('*')
      .execute();
  }

  // ====================
  // DELETE KIOS
  // ====================
  async remove(id: string) {
    const result = await this.kioskRepository.delete(id);

    if (result.affected === 0) {
      throw new NotFoundException('Kiosk not found');
    }

    return { message: 'Kiosk deleted successfully' };
  }

  // ====================
  // MEMBUAT KIOKS DENGAN BANYAK
  // ====================
  async createMany(dto: CreateManyKioskDto) {
    const { zoneId, kiosks } = dto;

    const zone = await this.zoneRepository.findOneBy({ id: zoneId });

    if (!zone) {
      throw new NotFoundException('Zone not found');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const kioskRepo = queryRunner.manager.getRepository(Kiosk);

      const lastKiosk = await kioskRepo.findOne({
        where: { zone: { id: zoneId } },
        order: { sequence: 'DESC' },
      });

      let nextSequence = lastKiosk ? lastKiosk.sequence + 1 : 1;

      const entities: Kiosk[] = [];

      for (const kiosk of kiosks) {
        const closed = [...kiosk.coordinates, kiosk.coordinates[0]];

        const geoJson = {
          type: 'Polygon',
          coordinates: [closed],
        };

        await this.validateKioskGeometry(geoJson, zoneId);

        const code = `${zone.code}${nextSequence}`;

        const entity = kioskRepo.create({
          code,
          sequence: nextSequence,
          geometry: () => `
          ST_SetSRID(
            ST_GeomFromGeoJSON('${JSON.stringify(geoJson)}'),
            4326
          )
        `,
          zone,
        });

        entities.push(entity);

        nextSequence++;
      }

      const saved = await kioskRepo.save(entities);

      await queryRunner.commitTransaction();

      return saved;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // ====================
  // BOOKING KIOS
  // ====================
  async bookKiosk(id: string) {
    const kiosk = await this.kioskRepository.findOne({
      where: { id },
      relations: {
        zone: true,
      },
    });

    if (!kiosk) {
      throw new NotFoundException('Kiosk not found');
    }

    // ❗ Cegah double booking
    if (kiosk.status === KioskStatus.BOOKED) {
      throw new BadRequestException('Kiosk already booked');
    }

    kiosk.status = KioskStatus.BOOKED;

    return this.kioskRepository.save(kiosk);
  }

  // ====================
  // BATAL BOOKING KIOS
  // ====================
  async unbookKiosk(id: string) {
    const kiosk = await this.kioskRepository.findOneBy({ id });

    if (!kiosk) {
      throw new NotFoundException('Kiosk not found');
    }

    if (kiosk.status === KioskStatus.AVAILABLE) {
      throw new BadRequestException('Kiosk already available');
    }

    kiosk.status = KioskStatus.AVAILABLE;

    return this.kioskRepository.save(kiosk);
  }

  // ====================
  // AMBIL KIOS DARI ZONA
  // ====================
  // async getKiosksByZone(zoneId: string) {
  //   const zone = await this.zoneRepository.findOneBy({ id: zoneId });

  //   if (!zone) {
  //     throw new NotFoundException('Zona tidak ditemukan');
  //   }

  //   const kiosks = await this.kioskRepository
  //     .createQueryBuilder('kiosk')
  //     .where('kiosk.zone_id = :zoneId', { zoneId })
  //     .select([
  //       'kiosk.id as id',
  //       'kiosk.code as code',
  //       'kiosk.displayName as "displayName"',
  //     ])
  //     .addSelect('ST_AsGeoJSON(kiosk.geometry)::json', 'geometry')
  //     .getRawMany();

  //   return kiosks.map((k) => ({
  //     id: k.id,
  //     code: k.code,

  //     status: k.displayName ? 'occupied' : 'available',

  //     geometry: k.geometry,
  //   }));
  // }

  // ====================
  // AMBIL KIOS DARI ZONA
  // ====================
  //  async getKiosksByZone(zoneId: string) {
  //     const zone = await this.zoneRepository.findOneBy({
  //       id: zoneId,
  //     });

  //     if (!zone) {
  //       throw new NotFoundException('Zona tidak ditemukan');
  //     }

  //     const kiosks = await this.kioskRepository
  //       .createQueryBuilder('kiosk')

  //       .leftJoin('kiosk.pannellums', 'pannellum')

  //       .where('kiosk.zone_id = :zoneId', {
  //         zoneId,
  //       })

  //       .select([
  //         'kiosk.id as id',
  //         'kiosk.code as code',
  //         'kiosk.displayName as "displayName"',
  //       ])

  //       .addSelect('ST_AsGeoJSON(kiosk.geometry)::json', 'geometry')

  //       // =========================
  //       // PANNELLUMS JSON
  //       // =========================
  //       .addSelect(
  //         `
  //       COALESCE(
  //         json_agg(
  //           DISTINCT jsonb_build_object(
  //             'id', pannellum.id,
  //             'filePath', pannellum.filePath,
  //             'label', pannellum.label,
  //             'order', pannellum.order,
  //             'haov', pannellum.haov,
  //             'vaov', pannellum.vaov,
  //             'voffset', pannellum.voffset
  //           )
  //         ) FILTER (WHERE pannellum.id IS NOT NULL),
  //         '[]'
  //       )
  //     `,
  //         'pannellums',
  //       )

  //       .groupBy('kiosk.id')

  //       .getRawMany();

  //     return kiosks.map((k) => ({
  //       id: k.id,

  //       code: k.code,

  //       status: k.displayName ? 'occupied' : 'available',

  //       geometry: k.geometry,

  //       pannellums: k.pannellums || [],
  //     }));
  //   }

  // ====================
  // AMBIL KIOS DARI ZONA (DENGAN DATA LOKASI & PANNELLUMS)
  // ====================
  async getKiosksByZone(zoneId: string) {
    // 1. Ambil zona beserta relasi lokasi-nya (dari Code 1 & Code 2)
    const zone = await this.zoneRepository.findOne({
      where: { id: zoneId },
      relations: ['location'], // Memastikan relasi lokasi dimuat dari Code 1
    });

    if (!zone) {
      throw new NotFoundException('Zona tidak ditemukan');
    }

    // 2. Query kios dengan menggabungkan semua join, select, dan group by
    const kiosks = await this.kioskRepository
      .createQueryBuilder('kiosk')
      .leftJoin('kiosk.zone', 'zone') // Dari Code 1
      .leftJoin('zone.location', 'location') // Dari Code 1
      .leftJoin('kiosk.pannellums', 'pannellum') // Dari Code 2
      .where('kiosk.zone_id = :zoneId', { zoneId })
      .select([
        'kiosk.id as id',
        'kiosk.code as code',
        'kiosk.displayName as "displayName"',
        'location.id as "locationId"', // Dari Code 1
        'location.name as "locationName"', // Dari Code 1
      ])
      .addSelect('ST_AsGeoJSON(kiosk.geometry)::json', 'geometry')
      .addSelect('ST_AsGeoJSON(location.geom)::json', 'locationGeom') // Dari Code 1
      // =========================
      // PANNELLUMS JSON (Dari Code 2)
      // =========================
      .addSelect(
        `
      COALESCE(
        json_agg(
          DISTINCT jsonb_build_object(
            'id', pannellum.id,
            'filePath', pannellum.filePath,
            'label', pannellum.label,
            'order', pannellum.order,
            'haov', pannellum.haov,
            'vaov', pannellum.vaov,
            'voffset', pannellum.voffset
          )
        ) FILTER (WHERE pannellum.id IS NOT NULL),
        '[]'
      )
    `,
        'pannellums',
      )
      // Group By wajib ditambahkan karena ada agregasi json_agg dan join location
      .groupBy('kiosk.id')
      .addGroupBy('location.id')
      .getRawMany();

    // 3. Mapping data return gabungan
    return kiosks.map((k) => ({
      id: k.id,
      code: k.code,
      status: k.displayName ? 'occupied' : 'available',
      geometry: k.geometry,
      // Kirimkan data lokasi agar frontend tidak kosong (Dari Code 1)
      location: {
        id: k.locationId,
        name: k.locationName,
        geom: k.locationGeom,
      },
      // Kirimkan data pannellums (Dari Code 2)
      pannellums: k.pannellums || [],
    }));
  }

  // ====================
  // VALIDASI GEOMETRY VALID
  // ====================
  private async validateGeometryValid(geometry: any) {
    const result = await this.kioskRepository.query(
      `
    SELECT ST_IsValid(
      ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)
    ) as is_valid
    `,
      [JSON.stringify(geometry)],
    );

    if (!result[0]?.is_valid) {
      throw new BadRequestException('Invalid geometry shape');
    }
  }

  // ====================
  // VALIDASI MINIMUM AREA
  // ====================
  private async validateMinimumArea(geometry: any) {
    const result = await this.kioskRepository.query(
      `
    SELECT ST_Area(
      ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)::geography
    ) as area
    `,
      [JSON.stringify(geometry)],
    );

    const area = Number(result[0]?.area || 0);

    console.log('KIOSK AREA:', area);

    if (area <= 0) {
      throw new BadRequestException('Invalid polygon geometry ❌');
    }

    const minArea = 0.1;

    if (area < minArea) {
      console.warn(`Kiosk kecil (${area.toFixed(4)} m²) ⚠️`);
    }
  }

  private ensurePolygonClosed(geometry: any): any {
    if (!geometry || geometry.type !== 'Polygon') {
      return geometry;
    }

    const ring = geometry.coordinates?.[0];

    if (!Array.isArray(ring) || ring.length < 3) {
      return geometry;
    }

    const first = ring[0];
    const last = ring[ring.length - 1];

    const isClosed = first[0] === last[0] && first[1] === last[1];

    if (isClosed) {
      return geometry;
    }

    return {
      ...geometry,
      coordinates: [[...ring, first], ...geometry.coordinates.slice(1)],
    };
  }

  // ====================
  // VALIDASI GEOMETRI AGAR DI DALAM ZONA
  // ====================
  private async validateKioskInsideZone(geometry: any, zoneId: string) {
    const fixedGeometry = this.ensurePolygonClosed(geometry);

    const result = await this.kioskRepository.query(
      `
    SELECT ST_Within(
      ST_SetSRID(ST_GeomFromGeoJSON($1), 4326),
      z.geom
    ) as is_within
    FROM zones z
    WHERE z.id = $2
    `,
      [JSON.stringify(fixedGeometry), zoneId],
    );

    if (!result[0]?.is_within) {
      throw new BadRequestException('Kiosk must be inside the selected zone');
    }
  }

  // ====================
  // VALIDASI KIOS TIDAK OVERLAP
  // ====================
  private async validateKioskOverlap(geometry: any, zoneId: string) {
    const result = await this.kioskRepository.query(
      `
    SELECT EXISTS (
      SELECT 1
      FROM kiosks
      WHERE zone_id = $1
      AND ST_Intersects(
        geometry,
        ST_SetSRID(ST_GeomFromGeoJSON($2), 4326)
      )
    ) as overlap
    `,
      [zoneId, JSON.stringify(geometry)],
    );

    if (result[0]?.overlap) {
      throw new BadRequestException('Kios overlap dengan kios lain');
    }
  }

  // ====================
  // VALIDASI TIDAK OVERLAP PADA UPDATE KIOS
  // ====================
  private async validateNoOverlapUpdate(
    geometry: any,
    zoneId: string,
    kioskId: string,
  ) {
    const result = await this.kioskRepository.query(
      `
    SELECT COUNT(*) as count
    FROM kiosks k
    WHERE k.zone_id = $1
    AND k.id != $2 -- 🔥 EXCLUDE DIRI SENDIRI
    AND ST_Intersects(
      k.geometry,
      ST_GeomFromGeoJSON($3)
    )
    `,
      [zoneId, kioskId, JSON.stringify(geometry)],
    );

    if (parseInt(result[0].count) > 0) {
      throw new BadRequestException('Kiosk overlaps with existing kiosk');
    }
  }

  // ====================
  // VALIDASI GEOMETRY HARUS POLYGON
  // ====================
  private async validateGeometryType(geometry: any) {
    const result = await this.kioskRepository.query(
      `
    SELECT GeometryType(
      ST_GeomFromGeoJSON($1)
    ) as type
    `,
      [JSON.stringify(geometry)],
    );

    let type = result[0]?.type;

    console.log('GEOMETRY TYPE:', type);

    if (!type) {
      throw new BadRequestException('Invalid geometry ❌');
    }

    type = type.toUpperCase();

    if (type !== 'POLYGON' && type !== 'MULTIPOLYGON') {
      throw new BadRequestException(
        `Geometry must be Polygon (got ${type}) ❌`,
      );
    }
  }

  // ====================
  // GABUNGAN SELURUH VALIDASI UNTUK BAGIAN GEOMETRI
  // ====================
  private async validateKioskGeometry(geometry: any, zoneId: string) {
    await this.validateGeometryType(geometry);
    await this.validateGeometryValid(geometry);
    await this.validateMinimumArea(geometry);
    await this.validateKioskInsideZone(geometry, zoneId);
    await this.validateKioskOverlap(geometry, zoneId);
  }
}
