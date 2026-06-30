import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Document } from './entities/document.entity';
import { DocumentSequence } from './entities/document-sequence.entity';

import { DocumentService } from './services/document.service';
import { DocumentsController } from './controllers/documents.controller';

import { CommonModule } from 'src/common/common.module'; 

@Module({
  imports: [
    TypeOrmModule.forFeature([Document, DocumentSequence]),
    CommonModule, 
  ],
  controllers: [DocumentsController],
  providers: [DocumentService],
  exports: [DocumentService],
})
export class DocumentsModule {}
