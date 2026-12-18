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
  CreateStockBatchRequest,
  createStockBatchRequestSchema,
  StockBatch,
  StockBatchDetail,
  UpdateStockBatchRequest,
  updateStockBatchRequestSchema,
} from '@paratus/shared';
import { z } from 'zod';
import { CurrentUser, MemberContext } from '../auth/auth-context';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { StockService } from './stock.service';

const listQuerySchema = z.object({ productId: z.uuid().optional() });

@Controller('stock-batches')
export class StockController {
  constructor(private readonly stock: StockService) {}

  @Get()
  list(
    @CurrentUser() user: MemberContext,
    @Query(new ZodValidationPipe(listQuerySchema))
    query: z.infer<typeof listQuerySchema>,
  ): Promise<StockBatchDetail[]> {
    return this.stock.list(user, query.productId);
  }

  @Post()
  create(
    @CurrentUser() user: MemberContext,
    @Body(new ZodValidationPipe(createStockBatchRequestSchema))
    body: CreateStockBatchRequest,
  ): Promise<StockBatch> {
    return this.stock.create(user, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateStockBatchRequestSchema))
    body: UpdateStockBatchRequest,
  ): Promise<StockBatch> {
    return this.stock.update(user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  delete(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.stock.delete(user, id);
  }
}
