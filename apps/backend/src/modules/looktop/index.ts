import { Module } from '@medusajs/framework/utils';
import LookTopModuleService from './service.js';

export const LOOKTOP_MODULE = 'looktopModuleService';

export default Module(LOOKTOP_MODULE, {
  service: LookTopModuleService,
});
