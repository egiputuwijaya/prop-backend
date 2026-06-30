import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { TestimonialsService } from '../services/testimonials.service';

import { CreateTestimonialDto } from '../dto/create-testimonial.dto';
import { UpdateTestimonialDto } from '../dto/update-testimonial.dto';

@Controller('testimonials')
export class TestimonialsController {
  constructor(private readonly testimonialsService: TestimonialsService) {}

  // =========================================================
  // CREATE
  // =========================================================
  @Post()
  create(@Body() createDto: CreateTestimonialDto) {
    return this.testimonialsService.create(createDto);
  }

  // =========================================================
  // FIND ALL (ADMIN)
  // =========================================================
  @Get()
  findAll() {
    return this.testimonialsService.findAll();
  }

  // =========================================================
  // FIND PUBLISHED (PUBLIC)
  // =========================================================
  @Get('published')
  findPublished() {
    return this.testimonialsService.findPublished();
  }

  // =========================================================
  // FIND ONE
  // =========================================================
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.testimonialsService.findOne(id);
  }

  // =========================================================
  // UPDATE
  // =========================================================
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateDto: UpdateTestimonialDto) {
    return this.testimonialsService.update(id, updateDto);
  }

  // =========================================================
  // DELETE
  // =========================================================
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.testimonialsService.remove(id);
  }
}
