import { Controller, Post, Body, Get } from '@nestjs/common';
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
  @ApiOperation({ summary: 'Get all clients' })
  async findAll() {
    return this.clientService.findAll();
  }
}
