import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/swagger/error-response.dto';
import { CurrentUser } from './decorators/current-user.decorator';
import { ProfileResponseDto } from './dto/profile-response.dto';
import { AuthGuard } from './guards/auth.guard';
import type { AuthUser } from './types/auth-user.type';

@ApiTags('Profile')
@ApiBearerAuth('session')
@ApiSecurity('brandId')
@Controller('profile')
export class ProfileController {
  @Get('me')
  @UseGuards(AuthGuard)
  @ApiOperation({
    summary: 'Get the current authenticated user',
    description:
      'Requires `Authorization: Bearer <token>` and `X-Brand-Id` matching the session tenant.',
  })
  @ApiOkResponse({ type: ProfileResponseDto })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'Missing or invalid session token',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'Session does not belong to the requested brand',
  })
  getProfile(@CurrentUser() user: AuthUser) {
    return { user };
  }
}
