import { SetMetadata } from '@nestjs/common';

/**
 * Decorator to require a specific service to be enabled for the user
 * @param serviceId The ID of the required service
 */
export const RequireService = (serviceId: string) => SetMetadata('service', serviceId);

/**
 * Decorator to require specific features of a service to be enabled
 * @param features Array of feature IDs that must be enabled
 */
export const RequireServiceFeatures = (features: string[]) => SetMetadata('serviceFeatures', features);

/**
 * Combined decorator to require both a service and specific features
 * @param serviceId The ID of the required service
 * @param features Array of feature IDs that must be enabled
 */
export const RequireServiceWithFeatures = (serviceId: string, features: string[]) => {
  return (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
    RequireService(serviceId)(target, propertyKey, descriptor);
    RequireServiceFeatures(features)(target, propertyKey, descriptor);
  };
};