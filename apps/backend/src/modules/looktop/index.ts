import { Module } from '@medusajs/framework/utils';
import LookTopModuleService from './service';

export const LOOKTOP_MODULE = 'looktopModuleService';

export default Module(LOOKTOP_MODULE, {
  service: LookTopModuleService,
});
