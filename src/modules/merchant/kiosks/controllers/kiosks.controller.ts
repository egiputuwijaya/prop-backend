import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Patch,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common';
import { KiosksService } from '../services/kiosks.service';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiOkResponse,
  ApiNotFoundResponse,
  ApiParam,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
  ApiCreatedResponse,
} from '@nestjs/swagger';
import { CreateLocationDto } from '../dto/create-location.dto';
import { CreateZoneDto } from '../dto/create-zone.dto';
import { UpdateKioskStatusDto } from '../dto/update-kiosk-status.dto';

import { UseGuards } from '@nestjs/common';
import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';
import { UpdateLocationDto } from '../dto/update-location.dto';
import { CreateZoneCategoryDto } from '../dto/create-zone-category.dto';
import { UpdateZoneCategoryDto } from '../dto/update-zone-category.dto';
import { UpdateZoneDto } from '../dto/update-zone.dto';
import { CreateKioskDto } from '../dto/create-kiosk.dto';
import { UpdateKioskByAdminDto } from '../dto/update-kiosk.dto';
import { CreateManyKioskDto } from '../dto/create-many-kiosk.dto';
import { LocationResponseDto } from '../dto/location-response.dto';
import { UpdateLocationResponseDto } from '../dto/update-location-response.dto';
import { DeleteLocationResponseDto } from '../dto/delete-location-response.dto';
import { LocationGeoJSONResponseDto } from '../dto/location-geojson-response.tdo';
import { ZoneResponseDto } from '../dto/zone-response.dto';
import { ZonesGeoJSONResponseDto } from '../dto/zones-geojson-response.dto';
import { DeleteZoneResponseDto } from '../dto/delete-zone-response.dto';
import { UpdateZoneResponseDto } from '../dto/update-zone-response.dto';
import { ZoneCategoryResponseDto } from '../dto/zone-category-response.dto';
import { ZoneGeoJSONResponseDto } from '../dto/zone-geojson-response.dto';
import { ZonesByLocationGeoJSONDto } from '../dto/zones-by-location-geojson.dto';
import { ZoneListResponseDto } from '../dto/zone-list-response.dto';
import { LocationGeoJSONListDto } from '../dto/location-geosjon-list.dto';
import { CreateKioskResponseDto } from '../dto/create-kiosk-response.dto';
import { CreateManyKioskResponseDto } from '../dto/create-many-kiosk-response.dto';
import { KioskResponseDto } from '../dto/kiosk-response.dto';
import { KioskDetailResponseDto } from '../dto/kiosk-detail-response.dto';
import { UpdateKioskResponseDto } from '../dto/update-kiosk-response.dto';
import { DeleteKioskResponseDto } from '../dto/delete-kiosk-response.dto';
import { KioskByZoneResponseDto } from '../dto/kiosk-by-zone.response.dto';

@ApiTags('Kiosks')
@Controller('kiosks')
export class KiosksController {
  constructor(private readonly kiosksService: KiosksService) {}

  // =========================
  // MEMBUAT LOKASI BARU (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post('locations')
  @ApiOperation({ summary: 'Membuat Lokasi Baru (ADMIN)' })
  createLocation(@Body() dto: CreateLocationDto) {
    return this.kiosksService.createLocation(dto);
  }

  // =========================
  // MENGAMBIL SEMUA LOKASI (PUBLIC)
  // =========================
  @Get('locations')
  @ApiOperation({
    summary: 'Ambil semua lokasi (PUBLIC)',
    description: `
Endpoint ini digunakan untuk mengambil semua data lokasi.

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Data ini biasanya digunakan untuk dropdown / map di frontend
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil daftar lokasi',
    type: LocationResponseDto,
    isArray: true,
    schema: {
      example: [
        {
          id: 'uuid-location-id',
          name: 'Mall SKA Pekanbaru',
          address: 'Jl. Soekarno Hatta No.114',
          latitude: -0.5071,
          longitude: 101.4478,
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-02T00:00:00.000Z',
        },
      ],
    },
  })
  getLocations() {
    return this.kiosksService.getLocations();
  }

  // =========================
  // DETAIL LOKASI DARI PUBLIC
  // =========================
  @Get('locations/:id')
  @ApiOperation({
    summary: 'Detail lokasi berdasarkan ID (PUBLIC)',
    description: `
Mengambil detail satu lokasi berdasarkan ID.

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Akan mengembalikan null jika lokasi tidak ditemukan
`,
  })
  @ApiParam({
    name: 'id',
    type: String,
    example: 'uuid-location-id',
    description: 'ID lokasi',
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil detail lokasi',
    type: LocationResponseDto,
    schema: {
      example: {
        id: 'uuid-location-id',
        name: 'Mall SKA Pekanbaru',
        address: 'Jl. Soekarno Hatta No.114',
        latitude: -0.5071,
        longitude: 101.4478,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Lokasi tidak ditemukan',
  })
  getLocation(@Param('id') id: string) {
    return this.kiosksService.getLocationDetail(id);
  }

  // =========================
  // UPDATE LOKASI (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Patch('locations/:id')
  @ApiOperation({
    summary: 'Update lokasi (ADMIN)',
    description: `
Endpoint untuk mengupdate lokasi.

Fitur:
- Update nama & deskripsi
- Update polygon (area lokasi)
- Validasi zona agar tetap berada dalam area

⚠️ Hanya ADMIN
⚠️ Jika polygon berubah, zona akan divalidasi
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-location-id',
    description: 'ID lokasi yang akan diupdate',
  })
  @ApiOkResponse({
    description: 'Location berhasil diupdate',
    type: UpdateLocationResponseDto,
    schema: {
      example: {
        message: 'Location berhasil diupdate',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Polygon tidak valid atau zona keluar area',
    schema: {
      examples: {
        invalidPolygon: {
          value: {
            statusCode: 400,
            message: 'Polygon tidak valid',
          },
        },
        invalidZones: {
          value: {
            statusCode: 400,
            error: 'INVALID_ZONES',
            invalidZones: [
              {
                id: 'zone-id',
                name: 'Zona A',
                geojson: {
                  type: 'Feature',
                  geometry: {},
                  properties: {
                    id: 'zone-id',
                    name: 'Zona A',
                  },
                },
              },
            ],
          },
        },
      },
    },
  })
  updateLocation(@Param('id') id: string, @Body() dto: UpdateLocationDto) {
    return this.kiosksService.updateLocation(id, dto);
  }

  // =========================
  // HAPUS LOKASI (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Delete('locations/:id')
  @ApiOperation({
    summary: 'Hapus Lokasi (ADMIN)',
    description: `
Endpoint untuk menghapus lokasi berdasarkan ID.

⚠️ Hanya ADMIN
⚠️ Membutuhkan JWT (Bearer Token)
⚠️ Tidak membutuhkan request body
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-location-id',
    description: 'ID lokasi yang akan dihapus',
  })
  @ApiOkResponse({
    description: 'Lokasi berhasil dihapus',
    type: DeleteLocationResponseDto,
    schema: {
      example: {
        message: 'deleted',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid atau belum login',
  })
  @ApiForbiddenResponse({
    description: 'Akses ditolak (bukan ADMIN)',
  })
  deleteLocation(@Param('id') id: string) {
    return this.kiosksService.deleteLocation(id);
  }

  // =========================
  // MENGAMBIL GEOJSON
  // =========================
  @Get('locations/:id/geojson')
  @ApiOperation({
    summary: 'Ambil GeoJSON lokasi (untuk tampilan map)',
    description: `
Mengambil data lokasi dalam format GeoJSON (Feature).

Digunakan untuk:
- Menampilkan polygon di map (Leaflet / Mapbox)
- Visualisasi area lokasi

⚠️ Format mengikuti standar GeoJSON
⚠️ Tidak membutuhkan autentikasi (PUBLIC)
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-location-id',
    description: 'ID lokasi',
  })
  @ApiOkResponse({
    description: 'GeoJSON lokasi berhasil diambil',
    type: LocationGeoJSONResponseDto,
    schema: {
      example: {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [101.4478, -0.5071],
              [101.448, -0.5072],
              [101.4482, -0.507],
              [101.4478, -0.5071],
            ],
          ],
        },
        properties: {
          id: 'uuid-location-id',
          name: 'Mall SKA Pekanbaru',
          description: 'Mall terbesar di Pekanbaru',
        },
      },
    },
  })
  getLocationGeoJSON(@Param('id') id: string) {
    return this.kiosksService.getLocationGeoJSON(id);
  }

  // ================= ZONE =================

  // =========================
  // BUAT ZONA (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post('zones')
  @ApiOperation({ summary: 'Buat Zona dalam Lokasi dalam Polygon (ADMIN)' })
  createZone(@Body() dto: CreateZoneDto) {
    return this.kiosksService.createZone(dto);
  }

  // =========================
  // MENGAMBIL ZONA (PUBLIC)
  // =========================
  @Get('zones')
  @ApiOperation({
    summary: 'Ambil semua zona (PUBLIC)',
    description: `
Mengambil semua zona yang tersedia.

Digunakan untuk:
- Menampilkan daftar zona
- Filtering kios berdasarkan zona
- Mapping zona ke lokasi

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil daftar zona',
    type: ZoneResponseDto,
    isArray: true,
    schema: {
      example: [
        {
          id: 'uuid-zone-id',
          name: 'Zona A',
          description: 'Zona khusus makanan',
          locationId: 'uuid-location-id',
          categories: [
            {
              id: 'uuid-category-id',
              name: 'Food & Beverage',
            },
          ],
        },
      ],
    },
  })
  getZones() {
    return this.kiosksService.getZones();
  }

  // =========================
  // MENGAMBIL SEMUA ZONA GEOJSON PUBLIC
  // =========================

  @Get('zones/geojson')
  @ApiOperation({
    summary: 'Ambil semua zona dalam format GeoJSON (PUBLIC)',
    description: `
Mengambil semua zona dalam format GeoJSON FeatureCollection.

Digunakan untuk:
- Menampilkan layer zona di map
- Visualisasi area zona
- Overlay dengan lokasi/kios

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Format mengikuti standar GeoJSON
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil semua zona dalam format GeoJSON',
    type: ZonesGeoJSONResponseDto,
    schema: {
      example: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [101.4478, -0.5071],
                  [101.448, -0.5072],
                  [101.4482, -0.507],
                  [101.4478, -0.5071],
                ],
              ],
            },
            properties: {
              id: 'uuid-zone-id',
              name: 'Zona A',
              description: 'Zona khusus makanan',
            },
          },
        ],
      },
    },
  })
  getZonesGeoJSON() {
    return this.kiosksService.getZonesGeoJSON();
  }

  // =========================
  // HAPUS ZONA (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Delete('zones/:id')
  @ApiOperation({
    summary: 'Hapus Zona (ADMIN)',
    description: `
Endpoint untuk menghapus zona berdasarkan ID.

⚠️ Hanya ADMIN
⚠️ Membutuhkan JWT (Bearer Token)
⚠️ Tidak membutuhkan request body

Response menggunakan DeleteResult dari TypeORM
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-zone-id',
    description: 'ID zona yang akan dihapus',
  })
  @ApiOkResponse({
    description: 'Zona berhasil dihapus',
    type: DeleteZoneResponseDto,
    schema: {
      example: {
        raw: [],
        affected: 1,
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid atau belum login',
  })
  @ApiForbiddenResponse({
    description: 'Akses ditolak (bukan ADMIN)',
  })
  deleteZone(@Param('id') id: string) {
    return this.kiosksService.deleteZone(id);
  }

  // =========================
  // UPDATE ZONA (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Patch('zones/:id')
  @ApiOperation({
    summary: 'Update Zona (ADMIN)',
    description: `
Update data zona.

Fitur:
- Update nama & deskripsi
- Update polygon zona
- Validasi agar tidak overlap dengan zona lain

⚠️ Hanya ADMIN
⚠️ Jika update polygon, wajib kirim locationId
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-zone-id',
    description: 'ID zona yang akan diupdate',
  })
  @ApiOkResponse({
    description: 'Zona berhasil diupdate',
    type: UpdateZoneResponseDto,
    schema: {
      examples: {
        simpleUpdate: {
          value: { success: true },
        },
        geometryUpdate: {
          value: { success: true },
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Zona overlap atau data tidak valid',
    schema: {
      examples: {
        overlap: {
          value: {
            statusCode: 400,
            message: 'Zona tidak boleh tumpang tindih',
          },
        },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  updateZone(@Param('id') id: string, @Body() dto: UpdateZoneDto) {
    return this.kiosksService.updateZone(id, dto);
  }

  // =========================
  // AMBIL ZONA BERDASRKAN PADA CATEGORI (PUBLIC)
  // =========================
  @Get('zones/by-category/:categoryId')
  @ApiOperation({
    summary: 'Ambil zona berdasarkan kategori (PUBLIC)',
    description: `
Mengambil daftar zona berdasarkan kategori dagangan.

Digunakan untuk:
- Step pilih zona (merchant apply kios)
- Filtering zona sesuai kategori

⚠️ Public endpoint
`,
  })
  @ApiParam({
    name: 'categoryId',
    description: 'ID kategori zona',
    example: 'uuid-category-id',
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil zona',
    schema: {
      example: [
        {
          id: 'zone-id',
          name: 'Zona A',
          code: 'A',
          locationName: 'Pasar Pusat',
          area: 1200,
          totalKios: 20,
          availableKios: 12,
          geojson: {
            type: 'FeatureCollection',
            features: [],
          },
        },
      ],
    },
  })
  @ApiNotFoundResponse({
    description: 'Kategori tidak ditemukan atau tidak memiliki zona',
  })
  getZonesByCategory(@Param('categoryId') categoryId: string) {
    return this.kiosksService.getZonesByCategory(categoryId);
  }

  // =========================
  // BUAT CATEGORY ZONA (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post('zone-categories')
  @ApiOperation({
    summary: 'Buat Category Zona (ADMIN)',
    description: `
Endpoint untuk membuat kategori zona baru.

Digunakan untuk:
- Mengelompokkan jenis kios dalam zona
- Validasi jenis bisnis dalam zona

⚠️ Nama kategori harus unik
⚠️ Hanya ADMIN
`,
  })
  @ApiCreatedResponse({
    description: 'Kategori berhasil dibuat',
    type: ZoneCategoryResponseDto,
    schema: {
      example: {
        id: 'uuid-category-id',
        name: 'Food & Beverage',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Kategori sudah ada',
    schema: {
      example: {
        statusCode: 400,
        message: 'Category already exists',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  create(@Body() dto: CreateZoneCategoryDto) {
    return this.kiosksService.createZoneCategory(dto);
  }

  // =========================
  // GET SEMUA CATEGORY (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Get('zone-categories')
  @ApiOperation({
    summary: 'Ambil semua Category Zona (ADMIN)',
    description: `
Mengambil semua kategori zona.

Digunakan untuk:
- Dropdown kategori saat create/update zona
- Filtering zona berdasarkan kategori

⚠️ Hanya ADMIN
⚠️ Data diurutkan berdasarkan terbaru (created_at DESC)
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil daftar kategori zona',
    type: ZoneCategoryResponseDto,
    isArray: true,
    schema: {
      examples: {
        withData: {
          value: [
            {
              id: 'uuid-category-id',
              name: 'Food & Beverage',
              createdAt: '2026-01-02T00:00:00.000Z',
              updatedAt: '2026-01-02T00:00:00.000Z',
            },
            {
              id: 'uuid-category-id-2',
              name: 'Fashion',
              createdAt: '2026-01-01T00:00:00.000Z',
              updatedAt: '2026-01-01T00:00:00.000Z',
            },
          ],
        },
        empty: {
          value: [],
        },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid atau belum login',
  })
  @ApiForbiddenResponse({
    description: 'Akses ditolak (bukan ADMIN)',
  })
  findAll() {
    return this.kiosksService.getZoneCategories();
  }

  // =========================
  // GET SEMUA CATEGORY (PUBLIC)
  // =========================
  @Get('zone-categories/public')
  @ApiOperation({
    summary: 'Ambil semua Category Zona (PUBLIC)',
    description: `
Digunakan untuk:
- Dropdown kategori saat merchant apply kios

⚠️ Bisa diakses semua user
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil kategori',
    type: ZoneCategoryResponseDto,
    isArray: true,
  })
  getAllPublic() {
    return this.kiosksService.getZoneCategories();
  }

  // =========================
  // GET DETAIL CATEGORY (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Get('zone-categories/:id')
  @ApiOperation({
    summary: 'Ambil detail Category Zona (ADMIN)',
    description: `
Mengambil detail satu kategori zona berdasarkan ID.

Digunakan untuk:
- Detail view category
- Edit category form

⚠️ Hanya ADMIN
⚠️ Akan error jika ID tidak ditemukan
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-category-id',
    description: 'ID category zona',
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil detail category',
    type: ZoneCategoryResponseDto,
    schema: {
      example: {
        id: 'uuid-category-id',
        name: 'Food & Beverage',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Category tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Category not found',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  findOne(@Param('id') id: string) {
    return this.kiosksService.getZoneCategory(id);
  }

  // =========================
  // UPDATE CATEGORY (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Patch('zone-categories/:id')
  @ApiOperation({
    summary: 'Update Category Zona (ADMIN)',
    description: `
Update data kategori zona.

Fitur:
- Update nama kategori
- Validasi nama tidak boleh duplikat

⚠️ Hanya ADMIN
⚠️ Field bersifat optional (PATCH)
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-category-id',
    description: 'ID category yang akan diupdate',
  })
  @ApiOkResponse({
    description: 'Kategori berhasil diupdate',
    type: ZoneCategoryResponseDto,
    schema: {
      example: {
        id: 'uuid-category-id',
        name: 'Food & Beverage Premium',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Nama kategori sudah digunakan',
    schema: {
      example: {
        statusCode: 400,
        message: 'Category name already used',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Category tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Category not found',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  update(@Param('id') id: string, @Body() dto: UpdateZoneCategoryDto) {
    return this.kiosksService.updateZoneCategory(id, dto);
  }

  // =========================
  // HAPUS CATEGORY (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Delete('zone-categories/:id')
  @ApiOperation({
    summary: 'Hapus Category Zona (ADMIN)',
    description: `
Menghapus kategori zona berdasarkan ID.

Response akan mengembalikan data kategori yang telah dihapus.

⚠️ Hanya ADMIN
⚠️ Akan error jika ID tidak ditemukan
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-category-id',
    description: 'ID category yang akan dihapus',
  })
  @ApiOkResponse({
    description: 'Kategori berhasil dihapus',
    type: ZoneCategoryResponseDto,
    schema: {
      example: {
        id: 'uuid-category-id',
        name: 'Food & Beverage',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Category tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Category not found',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  remove(@Param('id') id: string) {
    return this.kiosksService.deleteZoneCategory(id);
  }

  // =========================
  // GET CATEGORY (PUBLIC)
  // =========================
  @Get('zone-categories/public')
  @ApiOperation({
    summary: 'Ambil semua Category Zona (PUBLIC)',
    description: `
Mengambil semua kategori zona.

Digunakan untuk:
- Dropdown filter di halaman public
- Menampilkan kategori kios
- Filtering zona/kios

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Data diurutkan berdasarkan terbaru (created_at DESC)
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil kategori zona',
    type: ZoneCategoryResponseDto,
    isArray: true,
    schema: {
      examples: {
        withData: {
          value: [
            {
              id: 'uuid-category-id',
              name: 'Food & Beverage',
              createdAt: '2026-01-02T00:00:00.000Z',
              updatedAt: '2026-01-02T00:00:00.000Z',
            },
            {
              id: 'uuid-category-id-2',
              name: 'Fashion',
              createdAt: '2026-01-01T00:00:00.000Z',
              updatedAt: '2026-01-01T00:00:00.000Z',
            },
          ],
        },
        empty: {
          value: [],
        },
      },
    },
  })
  getCategoriesPublic() {
    return this.kiosksService.getZoneCategories();
  }

  // // =========================
  // // MENGAMBIL GEOJSON ZONA DARI ID (PUBLIC)
  // // =========================
  @Get('zones/:id/geojson')
  @ApiOperation({
    summary: 'GeoJSON Zona by ID',
    description: `
Mengambil satu zona dalam format GeoJSON (Feature).

Digunakan untuk:
- Highlight zona di map
- Detail view zona
- Interaksi klik zona

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Format mengikuti standar GeoJSON
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-zone-id',
    description: 'ID zona',
  })
  @ApiOkResponse({
    description: 'GeoJSON zona berhasil diambil',
    type: ZoneGeoJSONResponseDto,
    schema: {
      example: {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [101.4478, -0.5071],
              [101.448, -0.5072],
              [101.4482, -0.507],
              [101.4478, -0.5071],
            ],
          ],
        },
        properties: {
          id: 'uuid-zone-id',
          name: 'Zona A',
          description: 'Zona khusus makanan',
          locationId: 'uuid-location-id',
        },
      },
    },
  })
  getZoneGeoJson(@Param('id') id: string) {
    return this.kiosksService.getZoneGeoJson(id);
  }

  // // =========================
  // // MENGAMBIL ZONA DALAM SATU LOKASI (BELUM DIGUNAKAN)
  // // =========================
  @Get('locations/:id/zones')
  @ApiOperation({
    summary: 'Ambil semua zona dalam lokasi',
    description: `
Mengambil semua zona dalam satu lokasi dalam format GeoJSON (FeatureCollection).

Digunakan untuk:
- Load zona berdasarkan lokasi yang dipilih
- Menampilkan layer zona di map
- Filtering berdasarkan lokasi

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Output dalam format GeoJSON
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-location-id',
    description: 'ID lokasi',
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil zona dalam lokasi',
    type: ZonesByLocationGeoJSONDto,
    schema: {
      example: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [101.4478, -0.5071],
                  [101.448, -0.5072],
                  [101.4482, -0.507],
                  [101.4478, -0.5071],
                ],
              ],
            },
            properties: {
              id: 'uuid-zone-id',
              name: 'Zona A',
              description: 'Zona khusus makanan',
              category: 'Food & Beverage',
            },
          },
        ],
      },
    },
  })
  getZonesByLocation(@Param('id') id: string) {
    return this.kiosksService.getZonesByLocation(id);
  }

  // // =========================
  // // MENGAMBIL LIST  ZONA DALAM SATU LOKASI
  // // =========================
  @Get('locations/:id/zones/list')
  @ApiOperation({
    summary: 'Ambil list zona dalam lokasi (lightweight)',
    description: `
Mengambil daftar zona dalam satu lokasi (versi ringan).

Digunakan untuk:
- Dropdown/select zone
- Form input (pilih zona)
- Filtering sederhana

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Hanya mengembalikan id & name (tanpa geometry)
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-location-id',
    description: 'ID lokasi',
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil daftar zona (lightweight)',
    type: ZoneListResponseDto,
    isArray: true,
    schema: {
      examples: {
        withData: {
          value: [
            {
              id: 'uuid-zone-id',
              name: 'Zona A',
            },
            {
              id: 'uuid-zone-id-2',
              name: 'Zona B',
            },
          ],
        },
        empty: {
          value: [],
        },
      },
    },
  })
  getZonesList(@Param('id') id: string) {
    return this.kiosksService.getZonesListByLocation(id);
  }

  // =========================
  // MENGAMBIL SEMUA LOCATION GEOJSON (PUBLIC)
  // =========================
  @Get('locations/geojson')
  @ApiOperation({
    summary: 'Ambil semua lokasi dalam format GeoJSON',
    description: `
Mengambil semua lokasi dengan geometry dalam format GeoJSON.

⚠️ Format bukan FeatureCollection
⚠️ Geometry berada di field "geojson"

Digunakan untuk:
- Render semua lokasi di map
- Layer lokasi
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil semua lokasi dalam format GeoJSON',
    type: LocationGeoJSONListDto,
    isArray: true,
    schema: {
      example: [
        {
          id: 'uuid-location-id',
          name: 'Mall SKA Pekanbaru',
          description: 'Mall terbesar di Pekanbaru',
          geojson: {
            type: 'Polygon',
            coordinates: [
              [
                [101.4478, -0.5071],
                [101.448, -0.5072],
                [101.4482, -0.507],
                [101.4478, -0.5071],
              ],
            ],
          },
        },
      ],
    },
  })
  getLocationsGeoJSON() {
    return this.kiosksService.getLocationsGeoJSON();
  }

  // // ================= KIOSKS =================

  // =========================
  // MEMBUAT KIOS (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({
    summary: 'Membuat Kios Baru (ADMIN)',
    description: `
Membuat kios baru dalam suatu zona.

Fitur:
- Membuat polygon kios
- Validasi lokasi berada dalam zona
- Validasi tidak overlap dengan kios lain
- Validasi nama bisnis

⚠️ Hanya ADMIN
⚠️ Koordinat harus dalam format [longitude, latitude]
`,
  })
  @ApiCreatedResponse({
    description: 'Kios berhasil dibuat',
    type: CreateKioskResponseDto,
    schema: {
      example: {
        id: 'uuid-kiosk-id',
        zoneId: 'uuid-zone-id',
        geometry: {},
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Validasi gagal (geometry / bisnis)',
    schema: {
      examples: {
        invalidGeometry: {
          value: {
            statusCode: 400,
            message: 'Kiosk tidak berada dalam zona',
          },
        },
        duplicateBusiness: {
          value: {
            statusCode: 400,
            message: 'Nama bisnis sudah digunakan',
          },
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Zona tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Zone not found',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  createKiosk(@Body() dto: CreateKioskDto) {
    return this.kiosksService.create(dto);
  }

  // =========================
  // MEMBUAT BANYAK KIOSKS (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post('batch')
  @ApiOperation({
    summary: 'Membuat Banyak Kios Sekaligus (ADMIN)',
    description: `
Membuat banyak kios dalam satu zona sekaligus.

Fitur:
- Batch insert kios
- Transaction (jika 1 gagal → semua rollback)
- Validasi geometry per kios

⚠️ Hanya ADMIN
⚠️ Semua kios harus valid (tidak ada partial success)
`,
  })
  @ApiCreatedResponse({
    description: 'Semua kios berhasil dibuat',
    type: CreateManyKioskResponseDto,
    isArray: true,
    schema: {
      example: [
        {
          id: 'uuid-kiosk-id-1',
          name: 'Kios Kopi A',
          zoneId: 'uuid-zone-id',
          geometry: {},
        },
        {
          id: 'uuid-kiosk-id-2',
          name: 'Kios Kopi B',
          zoneId: 'uuid-zone-id',
          geometry: {},
        },
      ],
    },
  })
  @ApiBadRequestResponse({
    description: 'Validasi gagal (geometry / overlap)',
    schema: {
      example: {
        statusCode: 400,
        message: 'Kiosk tidak berada dalam zona',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Zona tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Zone not found',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  createManyKiosks(@Body() dto: CreateManyKioskDto) {
    return this.kiosksService.createMany(dto);
  }

  // =========================
  // MENGAMBIL SEMUA KIOS (PUBLIC)
  // =========================
  @Get()
  @ApiOperation({
    summary: 'Ambil Semua Kios (PUBLIC)',
    description: `
Mengambil semua data kios beserta relasi:

- Zone
- Location

Digunakan untuk:
- List kios
- Dashboard public
- Mapping kios ke lokasi & zona

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Data diurutkan terbaru (created_at DESC)
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil semua kios',
    type: KioskResponseDto,
    isArray: true,
    schema: {
      example: [
        {
          id: 'uuid-kiosk-id',
          name: 'Kios Kopi Mantap',
          geometry: {},
          zone: {
            id: 'uuid-zone-id',
            name: 'Zona A',
            location: {
              id: 'uuid-location-id',
              name: 'Mall SKA Pekanbaru',
            },
          },
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    },
  })
  getKiosks() {
    return this.kiosksService.findAll();
  }

  // =========================
  // MENGAMBIL DETAIL KIOS (PUBLIC)
  // =========================
  @Get(':id')
  @ApiOperation({
    summary: 'Ambil Detail Kios (PUBLIC)',
    description: `
Mengambil detail satu kios berdasarkan ID.

Digunakan untuk:
- Detail view kios
- Highlight kios di map
- Informasi status kios

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Geometry sudah dalam format GeoJSON
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-kiosk-id',
    description: 'ID kios',
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil detail kios',
    type: KioskDetailResponseDto,
    schema: {
      example: {
        id: 'uuid-kiosk-id',
        name: 'Kios Kopi Mantap',
        status: 'AVAILABLE',
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [101.4478, -0.5071],
              [101.4479, -0.5072],
              [101.448, -0.5071],
              [101.4478, -0.5071],
            ],
          ],
        },
        zone: {
          id: 'uuid-zone-id',
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Kios tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Kiosk not found',
      },
    },
  })
  getKioskById(@Param('id') id: string) {
    return this.kiosksService.findOne(id);
  }

  // =========================
  // UPDATE KIOS (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({
    summary: 'Update Kios (ADMIN)',
    description: `
Update data kios.

Fitur:
- Update nama kios
- Update polygon kios
- Validasi agar tetap dalam zona
- Validasi tidak overlap dengan kios lain

⚠️ Hanya ADMIN
⚠️ Semua field bersifat optional (PATCH)
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-kiosk-id',
    description: 'ID kios yang akan diupdate',
  })
  @ApiOkResponse({
    description: 'Kios berhasil diupdate',
    type: UpdateKioskResponseDto,
    schema: {
      example: {
        raw: [
          {
            id: 'uuid-kiosk-id',
            name: 'Kios Kopi Updated',
          },
        ],
        affected: 1,
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Validasi gagal (geometry / overlap)',
    schema: {
      examples: {
        outsideZone: {
          value: {
            statusCode: 400,
            message: 'Kiosk tidak berada dalam zona',
          },
        },
        overlap: {
          value: {
            statusCode: 400,
            message: 'Kiosk overlap dengan kios lain',
          },
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Kios tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Kiosk not found',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  updateKiosk(@Param('id') id: string, @Body() dto: UpdateKioskByAdminDto) {
    return this.kiosksService.update(id, dto);
  }

  // =========================
  // HAPUS KIOS (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({
    summary: 'Hapus Kios (ADMIN)',
    description: `
Menghapus kios berdasarkan ID.

⚠️ Hanya ADMIN
⚠️ Akan error jika kios tidak ditemukan
⚠️ Tidak membutuhkan request body
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-kiosk-id',
    description: 'ID kios yang akan dihapus',
  })
  @ApiOkResponse({
    description: 'Kios berhasil dihapus',
    type: DeleteKioskResponseDto,
    schema: {
      example: {
        message: 'Kiosk deleted successfully',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Kios tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Kiosk not found',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  deleteKiosk(@Param('id') id: string) {
    return this.kiosksService.remove(id);
  }

  // =========================
  // AMBIL KIOS BERDASRKAN PADA ZONA
  // =========================
  @Get('by-zone/:zoneId')
  @ApiOperation({
    summary: 'Ambil kios berdasarkan zona (PUBLIC)',
    description: `
Mengambil seluruh kios dalam sebuah zona.

Digunakan untuk:
- Step pilih kios (merchant apply)
- Menampilkan kios pada map
- Menampilkan grid kios

Status kios:
- available → belum digunakan
- occupied → sudah digunakan
`,
  })
  @ApiParam({
    name: 'zoneId',
    description: 'ID zona yang dipilih user',
    example: 'uuid-zone-id',
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil kios',
    type: KioskByZoneResponseDto,
    isArray: true,
  })
  @ApiBadRequestResponse({
    description: 'Format zoneId tidak valid',
  })
  @ApiNotFoundResponse({
    description: 'Zona tidak ditemukan',
  })
  getKiosksByZone(@Param('zoneId', new ParseUUIDPipe()) zoneId: string) {
    return this.kiosksService.getKiosksByZone(zoneId);
  }

  // // =========================
  // // BOOKING KIOS (ADMIN)
  // // =========================
  // @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  // @Roles(RoleEnum.ADMIN)
  // @ApiBearerAuth()
  // @Patch(':id/book')
  // @ApiOperation({ summary: 'Booking Kios (ADMIN)' })
  // bookKiosk(@Param('id') id: string) {
  //   return this.kiosksService.bookKiosk(id);
  // }

  // // =========================
  // // AMBIL KIOS DARI ZONA
  // // =========================
  // @Get('zones/:id/kiosks')
  // @ApiOperation({ summary: 'Ambil kios dalam satu zona' })
  // getKiosksByZone(@Param('id') id: string) {
  //   return this.kiosksService.getKiosksByZone(id);
  // }

  // // =========================
  // // BATAL KIOSK (ADMIN)
  // // =========================
  // @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  // @Roles(RoleEnum.ADMIN)
  // @ApiBearerAuth()
  // @Patch(':id/unbook')
  // @ApiOperation({ summary: 'Batalkan Booking Kios (ADMIN)' })
  // unbookKiosk(@Param('id') id: string) {
  //   return this.kiosksService.unbookKiosk(id);
  // }

  // ================= GIS =================
}


