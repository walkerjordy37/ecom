import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BoutiqueStatus } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { BoutiqueOwnerGuard } from './guards/boutique-owner.guard';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { BoutiquesService } from './boutiques.service';
import { CreateBoutiqueDto } from './dto/create-boutique.dto';
import { UpdateBoutiqueDto } from './dto/update-boutique.dto';
import { ParseEnumPipe } from '@nestjs/common';

@ApiTags('boutiques')
@ApiBearerAuth()
@Controller('boutiques')
export class BoutiquesController {
  constructor(private readonly boutiquesService: BoutiquesService) {}

  /** POST /boutiques — création de la boutique (statut PENDING) */
  @Post()
  @Roles('VENDEUR', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Créer une boutique (PENDING)' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateBoutiqueDto) {
    return this.boutiquesService.create(user.id, dto);
  }

  /** GET /boutiques/my — boutiques de l'utilisateur connecté */
  @Get('my')
  @Roles('VENDEUR', 'ADMIN')
  @ApiOperation({ summary: 'Boutiques de l’utilisateur connecté' })
  findMy(@CurrentUser() user: AuthenticatedUser) {
    return this.boutiquesService.findMy(user.id);
  }

  /** PATCH /boutiques/:id — mise à jour (protégé par BoutiqueOwnerGuard) */
  @Patch(':id')
  @UseGuards(BoutiqueOwnerGuard)
  @Roles('VENDEUR', 'ADMIN')
  @ApiOperation({ summary: 'Mettre à jour une boutique (propriétaire)' })
  update(@Param('id') id: string, @Body() dto: UpdateBoutiqueDto) {
    return this.boutiquesService.update(id, dto);
  }

  /**
   * GET /boutiques/public/:slug — profil public complet (vitrine).
   * Public : identité + config + catégories + produits actifs.
   * Déclaré avant @Get(':id') pour que le segment « public » ne matche pas :id.
   */
  @Public()
  @Get('public/:slug')
  @ApiOperation({ summary: 'Profil public d’une boutique (vitrine)' })
  findPublic(@Param('slug') slug: string) {
    return this.boutiquesService.findPublicBySlug(slug);
  }

  /** PATCH /boutiques/:id/status — cycle de vie (réservé admin plateforme) */
  @Patch(':id/status')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Changer le statut d’une boutique (admin)' })
  updateStatus(
    @Param('id') id: string,
    @Body('status', new ParseEnumPipe(BoutiqueStatus)) status: BoutiqueStatus,
  ) {
    return this.boutiquesService.updateStatus(id, status);
  }

  /** GET /boutiques/:id — détail pour le propriétaire */
  @Get(':id')
  @UseGuards(BoutiqueOwnerGuard)
  @Roles('VENDEUR', 'ADMIN')
  @ApiOperation({ summary: 'Détail d’une boutique (propriétaire)' })
  findOne(@Param('id') id: string) {
    return this.boutiquesService.findOneForOwner(id);
  }
}
