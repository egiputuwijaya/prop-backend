import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  Delete,
  UseGuards,
  Req,
} from '@nestjs/common';

import { ReviewService } from '../services/review.service';
import { CreateReviewDto } from '../dto/create-review.dto';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';

@Controller('reviews')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  // =========================================
  // CREATE / UPDATE REVIEW (PUBLIC)
  // =========================================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.PUBLIC)
  @Post(':kioskId')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create or Update Review (PUBLIC)',
    description: `
User public dapat memberikan atau mengubah review pada kios.

📌 Behavior:
- Jika belum pernah review → create
- Jika sudah pernah → update

📌 Validasi:
- Rating: 0 – 5 (step 0.5)
- Comment: optional, max 300 karakter
`,
  })
  @ApiParam({
    name: 'kioskId',
    type: String,
    required: true,
    example: 'kiosk-123',
  })
  @ApiResponse({
    status: 201,
    description: 'Review created or updated successfully',
  })
  async createOrUpdate(
    @Req() req: any,
    @Param('kioskId') kioskId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewService.createOrUpdate(req.user, kioskId, dto);
  }

  // =========================================
  // GET REVIEWS BY KIOSK (PUBLIC)
  // =========================================
  @Get('kiosk/:kioskId')
  @ApiOperation({
    summary: 'Get Reviews by Kiosk',
    description: `
Mengambil semua review pada kios.

📌 Sorting:
- Berdasarkan terbaru (createdAt DESC)

📌 Include:
- Data user
`,
  })
  @ApiParam({
    name: 'kioskId',
    type: String,
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'List of reviews',
  })
  async getByKiosk(@Param('kioskId') kioskId: string) {
    return this.reviewService.findByKiosk(kioskId);
  }

  // =========================================
  // GET MY REVIEW (PUBLIC)
  // =========================================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.PUBLIC)
  @Get('kiosk/:kioskId/me')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get My Review',
    description: `
Mengambil review milik user yang sedang login pada kios tertentu.

Digunakan untuk:
- Prefill form edit review di frontend
`,
  })
  async getMyReview(@Req() req: any, @Param('kioskId') kioskId: string) {
    return this.reviewService.findMyReview(req.user, kioskId);
  }

  // =========================================
  // HAPUS REVIEW DARI PUBLIC SENDIRI
  // =========================================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.PUBLIC)
  @Delete(':id/my')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete My Review (PUBLIC)',
    description: `
User public dapat menghapus review miliknya sendiri.

📌 Tidak bisa menghapus review milik user lain
`,
  })
  async deleteMyReview(@Req() req: any, @Param('id') id: string) {
    return this.reviewService.deleteMyReview(req.user, id);
  }

  // =========================================
  // DELETE REVIEW (ADMIN)
  // =========================================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Delete(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete Review (ADMIN)',
    description: `
Admin dapat menghapus review yang tidak pantas.
`,
  })
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Review deleted successfully',
  })
  async delete(@Param('id') id: string) {
    return this.reviewService.delete(id);
  }

  // =========================================
  // GET AGGREGATE (AVG + COUNT)
  // =========================================
  @Get('kiosk/:kioskId/aggregate')
  @ApiOperation({
    summary: 'Get Rating Aggregate',
    description: `
Mengambil rata-rata rating dan total review pada kios.

📌 Output:
- averageRating
- totalReviews
`,
  })
  async getAggregate(@Param('kioskId') kioskId: string) {
    return this.reviewService.getAggregate(kioskId);
  }

  // =========================================
  // MELIHAT REVIEW DI FITUR KIOS SAYA
  // =========================================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.MERCHANT)
  @Get('merchant/kiosks/:kioskId')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get Reviews for My Kiosk (MERCHANT)',
    description: `
Merchant dapat melihat semua review pada kios miliknya sendiri.

🔒 Security:
- Hanya bisa akses kios milik sendiri
- Jika bukan miliknya → forbidden
`,
  })
  async getMerchantKioskReviews(
    @Req() req: any,
    @Param('kioskId') kioskId: string,
  ) {
    return this.reviewService.getMerchantKioskReviews(req.user, kioskId);
  }

  // =========================================
  // GET ALL REVIEWS (ADMIN)
  // =========================================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('admin')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get All Reviews (ADMIN)',
    description: `
Admin dapat melihat seluruh review dari semua kios.

📌 Digunakan untuk:
- Moderasi komentar
- Monitoring kualitas layanan
`,
  })
  @ApiResponse({
    status: 200,
    description: 'List of all reviews',
  })
  async getAllReviews() {
    return this.reviewService.findAll();
  }
}


