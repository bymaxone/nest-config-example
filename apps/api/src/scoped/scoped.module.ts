/**
 * @fileoverview Registers the scoped demonstration's own configuration with
 * `BymaxConfigModule.forRoot({ isGlobal: false })`, the synchronous, non-global
 * registration style, contrasted with `app.module.ts`'s asynchronous, global
 * registration. Being non-global is the whole point: `test/scoped-isolation.e2e-spec.ts`
 * proves a module that does not import this one cannot resolve the scoped
 * `ConfigService`.
 * @layer Module
 */

import { BymaxConfigModule } from '@bymax-one/nest-config'
import { Module } from '@nestjs/common'

import { scopedEnvSchema } from './scoped-env.schema.js'
import { ScopedInfoService } from './scoped-info.service.js'
import { ScopedController } from './scoped.controller.js'

/**
 * Feature module for the scoped, non-global configuration registration demonstration.
 */
@Module({
  imports: [BymaxConfigModule.forRoot({ schema: scopedEnvSchema, isGlobal: false })],
  controllers: [ScopedController],
  providers: [ScopedInfoService],
})
export class ScopedModule {}
