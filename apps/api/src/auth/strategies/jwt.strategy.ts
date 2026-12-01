import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { AppConfig } from '../../config/app-config.js';
import type { AuthUser, JwtPayload } from '../auth-types.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: AppConfig) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.accessSecret,
      ignoreExpiration: false,
    });
  }

  validate(payload: JwtPayload): AuthUser {
    if (payload.typ !== 'access') {
      throw new UnauthorizedException('Wrong token type');
    }
    return { id: payload.sub, email: payload.email, name: payload.name, role: payload.role };
  }
}
