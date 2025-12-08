import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Facture } from '../entities/Facture';
import { CreateFactureDto } from '../dto/create-facture.dto';

@Injectable()
export class FactureService {
  constructor(
    @InjectRepository(Facture)
    private readonly repo: Repository<Facture>,
  ) {}

  create(createDto: CreateFactureDto) {
    const ent = this.repo.create(createDto as any);
    return this.repo.save(ent);
  }

  findAll() {
    return this.repo.find();
  }
}
