import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PropertyTestimonial } from './entities/property-testimonial.entity';
import { PropertyTestimonialController } from './controllers/property-testimonial.controller';
import { PropertyTestimonialService } from './services/property-testimonial.service';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PropertyTestimonial], 'property'),
    CommonModule,
  ],
  controllers: [PropertyTestimonialController],
  providers: [PropertyTestimonialService],
})
export class PropertyTestimonialModule {}
