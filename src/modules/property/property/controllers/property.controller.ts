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
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { PropertyService } from '../services/property.service';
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
import { UpdatePropertyAvailabilityEnumDto } from '../dto/update-property-status.dto';

import { UseGuards } from '@nestjs/common';
import { PropertyJwtAuthGuard } from 'src/modules/property/auth/guards/property-jwt.guard';
import { PropertyRolesGuard } from 'src/modules/property/auth/guards/property-roles.guard';
import { PropertyRoles } from 'src/modules/property/auth/decorators/property-roles.decorator';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';
import { UpdateLocationDto } from '../dto/update-location.dto';
import { CreateZoneCategoryDto } from '../dto/create-zone-category.dto';
import { UpdateZoneCategoryDto } from '../dto/update-zone-category.dto';
import { UpdateZoneDto } from '../dto/update-zone.dto';
import { CreatePropertyDto } from '../dto/create-property.dto';
import { UpdatePropertyByAdminDto } from '../dto/update-property.dto';
import { CreateManyPropertyDto } from '../dto/create-many-property.dto';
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
import { CreatePropertyResponseDto } from '../dto/create-property-response.dto';
import { CreateManyPropertyResponseDto } from '../dto/create-many-property-response.dto';
import { PropertyResponseDto } from '../dto/property-response.dto';
import { PropertyDetailResponseDto } from '../dto/property-detail-response.dto';
import { UpdatePropertyResponseDto } from '../dto/update-property-response.dto';
import { DeletePropertyResponseDto } from '../dto/delete-property-response.dto';
import { PropertyByZoneResponseDto } from '../dto/property-by-zone.response.dto';

@ApiTags('Propertys')
@Controller('property/properties')
export class PropertyController {
  constructor(private readonly propertiesService: PropertyService) {}

  // =========================
  // EXPORT ADMIN
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Get('export/excel')
  @ApiOperation({ summary: 'Export Excel seluruh data properti (ADMIN)' })
  async exportExcel(
    @Res() res: Response,
    @Query('search') search?: string,
  ) {
    const workbook = await this.propertiesService.exportPropertiesExcel(search);
    const date = new Date().toISOString().split('T')[0];
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="data-properti-${date}.xlsx"`,
    );
    await workbook.xlsx.write(res);
    res.end();
  }

  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Get('export/pdf')
  @ApiOperation({ summary: 'Export PDF seluruh data properti (ADMIN)' })
  async exportPdf(
    @Res() res: Response,
    @Query('search') search?: string,
  ) {
    const buffer = await this.propertiesService.exportPropertiesPdf(search);
    const date = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="data-properti-${date}.pdf"`,
    );
    res.send(buffer);
  }

  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Get(':id/export/pdf')
  @ApiOperation({ summary: 'Export PDF detail properti (ADMIN)' })
  async exportDetailPdf(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const buffer = await this.propertiesService.exportPropertyDetailPdf(id);
    const date = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="detail-properti-${id}-${date}.pdf"`,
    );
    res.send(buffer);
  }

  // =========================
  // MEMBUAT LOKASI BARU (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post('locations')
  @ApiOperation({ summary: 'Membuat Lokasi Baru (ADMIN)' })
  createLocation(@Body() dto: CreateLocationDto) {
    return this.propertiesService.createLocation(dto);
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
    return this.propertiesService.getLocations();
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
    return this.propertiesService.getLocationDetail(id);
  }

  // =========================
  // UPDATE LOKASI (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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
    return this.propertiesService.updateLocation(id, dto);
  }

  // =========================
  // HAPUS LOKASI (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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
    return this.propertiesService.deleteLocation(id);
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
    return this.propertiesService.getLocationGeoJSON(id);
  }

  // ================= ZONE =================

  // =========================
  // BUAT ZONA (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post('zones')
  @ApiOperation({ summary: 'Buat Zona dalam Lokasi dalam Polygon (ADMIN)' })
  createZone(@Body() dto: CreateZoneDto) {
    return this.propertiesService.createZone(dto);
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
- Filtering properti berdasarkan zona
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
    return this.propertiesService.getZones();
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
- Overlay dengan lokasi/properti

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
    return this.propertiesService.getZonesGeoJSON();
  }

  // =========================
  // HAPUS ZONA (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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
    return this.propertiesService.deleteZone(id);
  }

  // =========================
  // UPDATE ZONA (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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
    return this.propertiesService.updateZone(id, dto);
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
- Step pilih zona (merchant apply properti)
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
          totalProperti: 20,
          availableProperti: 12,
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
    return this.propertiesService.getZonesByCategory(categoryId);
  }

  // =========================
  // BUAT CATEGORY ZONA (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post('zone-categories')
  @ApiOperation({
    summary: 'Buat Category Zona (ADMIN)',
    description: `
Endpoint untuk membuat kategori zona baru.

Digunakan untuk:
- Mengelompokkan jenis properti dalam zona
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
    return this.propertiesService.createZoneCategory(dto);
  }

  // =========================
  // GET SEMUA CATEGORY (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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
    return this.propertiesService.getZoneCategories();
  }

  // =========================
  // GET SEMUA CATEGORY (PUBLIC)
  // =========================
  @Get('zone-categories/public')
  @ApiOperation({
    summary: 'Ambil semua Category Zona (PUBLIC)',
    description: `
Digunakan untuk:
- Dropdown kategori saat merchant apply properti

⚠️ Bisa diakses semua user
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil kategori',
    type: ZoneCategoryResponseDto,
    isArray: true,
  })
  getAllPublic() {
    return this.propertiesService.getZoneCategories();
  }

  // =========================
  // GET DETAIL CATEGORY (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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
    return this.propertiesService.getZoneCategory(id);
  }

  // =========================
  // UPDATE CATEGORY (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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
    return this.propertiesService.updateZoneCategory(id, dto);
  }

  // =========================
  // HAPUS CATEGORY (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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
    return this.propertiesService.deleteZoneCategory(id);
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
- Menampilkan kategori properti
- Filtering zona/properti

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
    return this.propertiesService.getZoneCategories();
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
    return this.propertiesService.getZoneGeoJson(id);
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
    return this.propertiesService.getZonesByLocation(id);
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
    return this.propertiesService.getZonesListByLocation(id);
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
    return this.propertiesService.getLocationsGeoJSON();
  }

  // // ================= PROPERTIKS =================

  // =========================
  // MEMBUAT PROPERTI (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({
    summary: 'Membuat Properti Baru (ADMIN)',
    description: `
Membuat properti baru dalam suatu zona.

Fitur:
- Membuat polygon properti
- Validasi lokasi berada dalam zona
- Validasi tidak overlap dengan properti lain
- Validasi nama bisnis

⚠️ Hanya ADMIN
⚠️ Koordinat harus dalam format [longitude, latitude]
`,
  })
  @ApiCreatedResponse({
    description: 'Properti berhasil dibuat',
    type: CreatePropertyResponseDto,
    schema: {
      example: {
        id: 'uuid-property-id',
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
            message: 'Property tidak berada dalam zona',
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
  createProperty(@Body() dto: CreatePropertyDto) {
    return this.propertiesService.create(dto);
  }

  // =========================
  // MEMBUAT BANYAK PROPERTIKS (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Post('batch')
  @ApiOperation({
    summary: 'Membuat Banyak Properti Sekaligus (ADMIN)',
    description: `
Membuat banyak properti dalam satu zona sekaligus.

Fitur:
- Batch insert properti
- Transaction (jika 1 gagal → semua rollback)
- Validasi geometry per properti

⚠️ Hanya ADMIN
⚠️ Semua properti harus valid (tidak ada partial success)
`,
  })
  @ApiCreatedResponse({
    description: 'Semua properti berhasil dibuat',
    type: CreateManyPropertyResponseDto,
    isArray: true,
    schema: {
      example: [
        {
          id: 'uuid-property-id-1',
          name: 'Properti Kopi A',
          zoneId: 'uuid-zone-id',
          geometry: {},
        },
        {
          id: 'uuid-property-id-2',
          name: 'Properti Kopi B',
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
        message: 'Property tidak berada dalam zona',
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
  createManyPropertys(@Body() dto: CreateManyPropertyDto) {
    return this.propertiesService.createMany(dto);
  }

  // =========================
  // MENGAMBIL SEMUA PROPERTI (PUBLIC)
  // =========================
  @Get()
  @ApiOperation({
    summary: 'Ambil Semua Properti (PUBLIC)',
    description: `
Mengambil semua data properti beserta relasi:

- Zone
- Location

Digunakan untuk:
- List properti
- Dashboard public
- Mapping properti ke lokasi & zona

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Data diurutkan terbaru (created_at DESC)
`,
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil semua properti',
    type: PropertyResponseDto,
    isArray: true,
    schema: {
      example: [
        {
          id: 'uuid-property-id',
          name: 'Properti Kopi Mantap',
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
  getPropertys() {
    return this.propertiesService.findAll();
  }

  // =========================
  // MENGAMBIL PROPERTI TERVERIFIKASI (PUBLIC) — hanya APPROVED
  // =========================
  @Get('public/list')
  @ApiOperation({
    summary: 'Ambil semua properti terverifikasi (PUBLIC)',
    description:
      'Hanya mengembalikan properti dengan status APPROVED (sudah diverifikasi admin), beserta data owner & lokasi/zona.',
  })
  getPublicProperties() {
    return this.propertiesService.findAllPublic();
  }

  @Get('public/:id')
  @ApiOperation({
    summary: 'Ambil detail properti terverifikasi (PUBLIC)',
    description:
      'Detail satu properti terverifikasi (APPROVED) beserta foto panorama (pannellum).',
  })
  getPublicPropertyById(@Param('id') id: string) {
    return this.propertiesService.findOnePublic(id);
  }

  // =========================
  // MENGAMBIL DETAIL PROPERTI (PUBLIC)
  // =========================
  @Get(':id')
  @ApiOperation({
    summary: 'Ambil Detail Properti (PUBLIC)',
    description: `
Mengambil detail satu properti berdasarkan ID.

Digunakan untuk:
- Detail view properti
- Highlight properti di map
- Informasi status properti

⚠️ Tidak membutuhkan autentikasi (PUBLIC)
⚠️ Geometry sudah dalam format GeoJSON
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-property-id',
    description: 'ID properti',
  })
  @ApiOkResponse({
    description: 'Berhasil mengambil detail properti',
    type: PropertyDetailResponseDto,
    schema: {
      example: {
        id: 'uuid-property-id',
        name: 'Properti Kopi Mantap',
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
    description: 'Properti tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Property not found',
      },
    },
  })
  getPropertyById(@Param('id') id: string) {
    return this.propertiesService.findOne(id);
  }

  // =========================
  // UPDATE PROPERTI (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({
    summary: 'Update Properti (ADMIN)',
    description: `
Update data properti.

Fitur:
- Update nama properti
- Update polygon properti
- Validasi agar tetap dalam zona
- Validasi tidak overlap dengan properti lain

⚠️ Hanya ADMIN
⚠️ Semua field bersifat optional (PATCH)
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-property-id',
    description: 'ID properti yang akan diupdate',
  })
  @ApiOkResponse({
    description: 'Properti berhasil diupdate',
    type: UpdatePropertyResponseDto,
    schema: {
      example: {
        raw: [
          {
            id: 'uuid-property-id',
            name: 'Properti Kopi Updated',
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
            message: 'Property tidak berada dalam zona',
          },
        },
        overlap: {
          value: {
            statusCode: 400,
            message: 'Property overlap dengan properti lain',
          },
        },
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Properti tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Property not found',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  updateProperty(@Param('id') id: string, @Body() dto: UpdatePropertyByAdminDto) {
    return this.propertiesService.update(id, dto);
  }

  // =========================
  // HAPUS PROPERTI (ADMIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({
    summary: 'Hapus Properti (ADMIN)',
    description: `
Menghapus properti berdasarkan ID.

⚠️ Hanya ADMIN
⚠️ Akan error jika properti tidak ditemukan
⚠️ Tidak membutuhkan request body
`,
  })
  @ApiParam({
    name: 'id',
    example: 'uuid-property-id',
    description: 'ID properti yang akan dihapus',
  })
  @ApiOkResponse({
    description: 'Properti berhasil dihapus',
    type: DeletePropertyResponseDto,
    schema: {
      example: {
        message: 'Property deleted successfully',
      },
    },
  })
  @ApiNotFoundResponse({
    description: 'Properti tidak ditemukan',
    schema: {
      example: {
        statusCode: 404,
        message: 'Property not found',
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Token tidak valid',
  })
  @ApiForbiddenResponse({
    description: 'Bukan ADMIN',
  })
  deleteProperty(@Param('id') id: string) {
    return this.propertiesService.remove(id);
  }

  // =========================
  // AMBIL PROPERTI BERDASRKAN PADA ZONA
  // =========================
  @Get('by-zone/:zoneId')
  @ApiOperation({
    summary: 'Ambil properti berdasarkan zona (PUBLIC)',
    description: `
Mengambil seluruh properti dalam sebuah zona.

Digunakan untuk:
- Step pilih properti (merchant apply)
- Menampilkan properti pada map
- Menampilkan grid properti

Status properti:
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
    description: 'Berhasil mengambil properti',
    type: PropertyByZoneResponseDto,
    isArray: true,
  })
  @ApiBadRequestResponse({
    description: 'Format zoneId tidak valid',
  })
  @ApiNotFoundResponse({
    description: 'Zona tidak ditemukan',
  })
  getPropertysByZone(@Param('zoneId', new ParseUUIDPipe()) zoneId: string) {
    return this.propertiesService.getPropertysByZone(zoneId);
  }

  // // =========================
  // // BOOKING PROPERTI (ADMIN)
  // // =========================
  // @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  // @PropertyRoles(PropertyRoleEnum.ADMIN)
  // @ApiBearerAuth()
  // @Patch(':id/book')
  // @ApiOperation({ summary: 'Booking Properti (ADMIN)' })
  // bookProperty(@Param('id') id: string) {
  //   return this.propertiesService.bookProperty(id);
  // }

  // // =========================
  // // AMBIL PROPERTI DARI ZONA
  // // =========================
  // @Get('zones/:id/properties')
  // @ApiOperation({ summary: 'Ambil properti dalam satu zona' })
  // getPropertysByZone(@Param('id') id: string) {
  //   return this.propertiesService.getPropertysByZone(id);
  // }

  // // =========================
  // // BATAL PROPERTIK (ADMIN)
  // // =========================
  // @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  // @PropertyRoles(PropertyRoleEnum.ADMIN)
  // @ApiBearerAuth()
  // @Patch(':id/unbook')
  // @ApiOperation({ summary: 'Batalkan Booking Properti (ADMIN)' })
  // unbookProperty(@Param('id') id: string) {
  //   return this.propertiesService.unbookProperty(id);
  // }

  // ================= GIS =================
}
