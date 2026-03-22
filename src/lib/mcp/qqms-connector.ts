import { MCPConnector } from './mcp-client';

interface FuelStatus {
  vehicleId: string;
  currentLevel: number;
  maxCapacity: number;
  fuelType: string;
  qualityCertValid: boolean;
}

class MockQQMSConnector implements MCPConnector {
  name = 'QQMS';

  async connect() {}
  async disconnect() {}

  async healthCheck() {
    return { status: 'ok' as const, lastChecked: new Date() };
  }

  async getVehicleFuelLevel(vehicleId: string): Promise<FuelStatus> {
    return {
      vehicleId,
      currentLevel: 15000,
      maxCapacity: 20000,
      fuelType: 'JET_A1',
      qualityCertValid: true,
    };
  }

  async validateFuelQuality(vehicleId: string): Promise<{ valid: boolean; lastTest: Date }> {
    return { valid: true, lastTest: new Date() };
  }

  async checkFuelCertificates(vehicleId: string): Promise<{ allValid: boolean; certificates: string[] }> {
    return { allValid: true, certificates: ['QUALITY_CERT', 'DENSITY_CERT'] };
  }
}

export const qqmsConnector = new MockQQMSConnector();
