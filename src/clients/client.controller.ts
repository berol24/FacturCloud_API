import { Controller, Post, Body, Get, Query } from '@nestjs/common';
import { ClientService } from './client.service';
import { CreateClientDto } from '../dto/create-client.dto';
import { ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';

@Controller('clients')
export class ClientController {
  constructor(private readonly clientService: ClientService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new client' })
  @ApiBody({ type: CreateClientDto })
  @ApiResponse({ status: 201, description: 'Client created successfully' })
  async create(@Body() body: CreateClientDto) {
    return this.clientService.create(body);
  }

  @Get()
  @ApiOperation({ summary: 'Get all clients or find by SIRET or search' })
  async findAll(@Query('siret') siret?: string, @Query('search') search?: string) {
    if (siret) {
      const found = await this.clientService.findBySiret(siret);
      return found ? [found] : [];
    }
    if (search) {
      return this.clientService.search(search);
    }
    return this.clientService.findAll();
  }
}
