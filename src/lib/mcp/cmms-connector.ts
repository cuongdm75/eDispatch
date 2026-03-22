import { MCPConnector } from './mcp-client';

interface InspectionResult {
  vehicleId: string;
  type: 'DAILY' | 'PERIODIC';
  date: string;
  status: 'PASSED' | 'FAILED' | 'PENDING';
  notes?: string;
}

class MockCMMSConnector implements MCPConnector {
  name = 'CMMS';

  async connect() {}
  async disconnect() {}

  async healthCheck() {
    return { status: 'ok' as const, lastChecked: new Date() };
  }

  async getDailyInspection(vehicleId: string, date: string): Promise<InspectionResult> {
    return { vehicleId, type: 'DAILY', date, status: 'PASSED' };
  }

  async getPeriodicInspection(vehicleId: string): Promise<InspectionResult> {
    return {
      vehicleId,
      type: 'PERIODIC',
      date: new Date().toISOString().split('T')[0],
      status: 'PASSED',
    };
  }

  async isVehicleOperational(vehicleId: string): Promise<boolean> {
    const daily = await this.getDailyInspection(vehicleId, new Date().toISOString().split('T')[0]);
    const periodic = await this.getPeriodicInspection(vehicleId);
    return daily.status === 'PASSED' && periodic.status === 'PASSED';
  }
}

export const cmmsConnector = new MockCMMSConnector();
