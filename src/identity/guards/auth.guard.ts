import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { BRAND_ID_HEADER } from '../../common/constants/http-headers';
import { AuthService } from '../auth.service';
import { AuthUser } from '../types/auth-user.type';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();

    const token = this.extractBearerToken(request);
    const brandId = this.extractBrandId(request);

    if (!token) {
      throw new UnauthorizedException('Missing or invalid authorization token');
    }

    if (!brandId) {
      throw new UnauthorizedException('Missing X-Brand-Id header');
    }

    request.user = await this.authService.validateSession(token, brandId);
    return true;
  }

  private extractBearerToken(request: Request): string | undefined {
    const authorization = request.headers.authorization;
    if (!authorization) {
      return undefined;
    }

    const [scheme, token] = authorization.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return undefined;
    }

    return token;
  }

  private extractBrandId(request: Request): string | undefined {
    const brandId = request.headers[BRAND_ID_HEADER];
    return typeof brandId === 'string' && brandId.length > 0
      ? brandId
      : undefined;
  }
}
