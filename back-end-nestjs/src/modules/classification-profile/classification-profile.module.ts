import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassificationProfileController } from './classification-profile.controller';
import { ClassificationProfileService } from './classification-profile.service';
import { ClassificationProfile } from './entities/classification-profile.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ClassificationProfile])],
  controllers: [ClassificationProfileController],
  providers: [ClassificationProfileService],
  exports: [ClassificationProfileService],
})
export class ClassificationProfileModule {}
