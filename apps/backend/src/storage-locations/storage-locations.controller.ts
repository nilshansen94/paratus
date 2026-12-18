import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  DeleteStorageLocationQuery,
  deleteStorageLocationQuerySchema,
  StorageLocation,
  StorageLocationRequest,
  storageLocationRequestSchema,
} from '@paratus/shared';
import { Access } from '../auth/access';
import { CurrentUser, MemberContext } from '../auth/auth-context';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { StorageLocationsService } from './storage-locations.service';

@Controller('storage-locations')
export class StorageLocationsController {
  constructor(private readonly locations: StorageLocationsService) {}

  @Get()
  list(@CurrentUser() user: MemberContext): Promise<StorageLocation[]> {
    return this.locations.list(user);
  }

  @Access('admin')
  @Post()
  create(
    @CurrentUser() user: MemberContext,
    @Body(new ZodValidationPipe(storageLocationRequestSchema))
    body: StorageLocationRequest,
  ): Promise<StorageLocation> {
    return this.locations.create(user, body.name);
  }

  @Access('admin')
  @Patch(':id')
  rename(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(storageLocationRequestSchema))
    body: StorageLocationRequest,
  ): Promise<StorageLocation> {
    return this.locations.rename(user, id, body.name);
  }

  @Access('admin')
  @Delete(':id')
  @HttpCode(204)
  delete(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Query(new ZodValidationPipe(deleteStorageLocationQuerySchema))
    query: DeleteStorageLocationQuery,
  ): Promise<void> {
    return this.locations.delete(user, id, query.targetLocationId);
  }
}
