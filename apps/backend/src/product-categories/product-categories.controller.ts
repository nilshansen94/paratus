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
  Put,
} from '@nestjs/common';
import {
  AssignProductCategoryRequest,
  assignProductCategoryRequestSchema,
  ProductCategory,
  ProductCategoryRequest,
  productCategoryRequestSchema,
} from '@paratus/shared';
import {CurrentUser, MemberContext} from '../auth/auth-context';
import {ZodValidationPipe} from '../common/zod-validation.pipe';
import {ProductCategoriesService} from './product-categories.service';

/** Categories are organisation only, so every household member may manage them. */
@Controller('product-categories')
export class ProductCategoriesController {
  constructor(private readonly categories: ProductCategoriesService) {}

  @Get()
  list(@CurrentUser() user: MemberContext): Promise<ProductCategory[]> {
    return this.categories.list(user);
  }

  @Post()
  create(
    @CurrentUser() user: MemberContext,
    @Body(new ZodValidationPipe(productCategoryRequestSchema))
    body: ProductCategoryRequest,
  ): Promise<ProductCategory> {
    return this.categories.create(user, body.name);
  }

  @Put('assignments')
  @HttpCode(204)
  assign(
    @CurrentUser() user: MemberContext,
    @Body(new ZodValidationPipe(assignProductCategoryRequestSchema))
    body: AssignProductCategoryRequest,
  ): Promise<void> {
    return this.categories.assign(user, body);
  }

  @Patch(':id')
  rename(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(productCategoryRequestSchema))
    body: ProductCategoryRequest,
  ): Promise<ProductCategory> {
    return this.categories.rename(user, id, body.name);
  }

  @Delete(':id')
  @HttpCode(204)
  delete(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.categories.delete(user, id);
  }
}
