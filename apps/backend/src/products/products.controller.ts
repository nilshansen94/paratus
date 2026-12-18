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
  createProductRequestSchema,
  ListProductsQuery,
  listProductsQuerySchema,
  LookupProductQuery,
  lookupProductQuerySchema,
  Product,
  registerOffProductRequestSchema,
  UpdateProductRequest,
  updateProductRequestSchema,
} from '@paratus/shared';
import { z } from 'zod';
import { Access } from '../auth/access';
import { CurrentUser, MemberContext } from '../auth/auth-context';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  list(
    @CurrentUser() user: MemberContext,
    @Query(new ZodValidationPipe(listProductsQuerySchema))
    query: ListProductsQuery,
  ): Promise<Product[]> {
    return this.products.list(user, query);
  }

  @Get('lookup')
  lookup(
    @CurrentUser() user: MemberContext,
    @Query(new ZodValidationPipe(lookupProductQuerySchema))
    query: LookupProductQuery,
  ): Promise<Product> {
    return this.products.lookup(user, query.barcode);
  }

  @Post('off')
  registerOff(
    @CurrentUser() user: MemberContext,
    @Body(new ZodValidationPipe(registerOffProductRequestSchema))
    body: z.output<typeof registerOffProductRequestSchema>,
  ): Promise<Product> {
    return this.products.registerOff(user, body);
  }

  @Get(':id')
  get(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Product> {
    return this.products.get(user, id);
  }

  @Post()
  create(
    @CurrentUser() user: MemberContext,
    @Body(new ZodValidationPipe(createProductRequestSchema))
    body: z.output<typeof createProductRequestSchema>,
  ): Promise<Product> {
    return this.products.create(user, body);
  }

  @Access('admin')
  @Patch(':id')
  update(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateProductRequestSchema))
    body: UpdateProductRequest,
  ): Promise<Product> {
    return this.products.update(user, id, body);
  }

  @Access('admin')
  @Delete(':id')
  @HttpCode(204)
  delete(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.products.delete(user, id);
  }
}
