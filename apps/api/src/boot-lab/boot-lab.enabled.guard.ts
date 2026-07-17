/**
 * @fileoverview The feature-flag guard for the Boot Lab surface. It reads the
 * validated `features.bootLab` flag through `ConfigService` and, when the flag is
 * off, rejects every Boot Lab route with a 403 so the entire demonstration
 * surface can be disabled by configuration. The flag is a boot-validated boolean,
 * so the guard never parses the environment itself.
 * @layer Guard
 */

import { ConfigService } from '@bymax-one/nest-config'
import { ForbiddenException, Inject, Injectable } from '@nestjs/common'
import type { CanActivate } from '@nestjs/common'

import type { AppConfig } from '../config/env.schema.js'

/**
 * Allows a Boot Lab request only when the `features.bootLab` flag is enabled.
 */
@Injectable()
export class BootLabEnabledGuard implements CanActivate {
  public constructor(@Inject(ConfigService) private readonly config: ConfigService<AppConfig>) {}

  /**
   * Permit the request when the Boot Lab flag is on, otherwise reject with 403.
   *
   * @returns True when the flag is enabled.
   * @throws ForbiddenException with a value-free message when the flag is off.
   */
  public canActivate(): boolean {
    if (this.config.get('features.bootLab')) return true
    throw new ForbiddenException({
      error: { code: 'BOOT_LAB_DISABLED', message: 'the Boot Lab is disabled' },
    })
  }
}
