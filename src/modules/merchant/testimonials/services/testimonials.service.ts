import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Testimonial } from '../entities/testimonial.entity';

import { CreateTestimonialDto } from '../dto/create-testimonial.dto';
import { UpdateTestimonialDto } from '../dto/update-testimonial.dto';

@Injectable()
export class TestimonialsService {
  constructor(
    @InjectRepository(Testimonial)
    private readonly testimonialRepository: Repository<Testimonial>,
  ) {}

  // =========================================================
  // CREATE
  // =========================================================
  async create(createDto: CreateTestimonialDto) {
    const testimonial = this.testimonialRepository.create(createDto);

    return await this.testimonialRepository.save(testimonial);
  }

  // =========================================================
  // FIND ALL (ADMIN)
  // =========================================================
  async findAll() {
    return await this.testimonialRepository.find({
      order: {
        createdAt: 'DESC',
      },
    });
  }

  // =========================================================
  // FIND PUBLISHED (PUBLIC)
  // =========================================================
  async findPublished() {
    return await this.testimonialRepository.find({
      where: {
        isPublished: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  // =========================================================
  // FIND ONE
  // =========================================================
  async findOne(id: string) {
    const testimonial = await this.testimonialRepository.findOne({
      where: {
        id,
      },
    });

    if (!testimonial) {
      throw new NotFoundException('Testimonial not found');
    }

    return testimonial;
  }

  // =========================================================
  // UPDATE
  // =========================================================
  async update(id: string, updateDto: UpdateTestimonialDto) {
    const testimonial = await this.findOne(id);

    Object.assign(testimonial, updateDto);

    return await this.testimonialRepository.save(testimonial);
  }

  // =========================================================
  // DELETE
  // =========================================================
  async remove(id: string) {
    const testimonial = await this.findOne(id);

    await this.testimonialRepository.remove(testimonial);

    return {
      message: 'Testimonial deleted successfully',
    };
  }
}
