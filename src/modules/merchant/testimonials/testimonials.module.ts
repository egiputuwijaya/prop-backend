import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Testimonial } from './entities/testimonial.entity';

import { TestimonialsController } from './controllers/testimonials.controller';

import { TestimonialsService } from './services/testimonials.service';

@Module({
  imports: [TypeOrmModule.forFeature([Testimonial])],

  controllers: [TestimonialsController],

  providers: [TestimonialsService],

  exports: [TestimonialsService],
})
export class TestimonialsModule {}
