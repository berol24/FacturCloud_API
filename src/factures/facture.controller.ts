import { Controller, Post, Body, Get } from '@nestjs/common';
import { FactureService } from './facture.service';
import { CreateFactureDto } from '../dto/create-facture.dto';

@Controller('factures')
export class FactureController {
  constructor(private readonly service: FactureService) {}

  @Post()
  create(@Body() dto: CreateFactureDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }
}
