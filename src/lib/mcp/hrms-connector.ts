import { MCPConnector } from './mcp-client';

interface StaffInfo {
  id: string;
  name: string;
  level: string;
  certExpiry: Date | null;
  trainingStatus: string;
}

class MockHRMSConnector implements MCPConnector {
  name = 'HRMS';

  async connect() {}
  async disconnect() {}

  async healthCheck() {
    return { status: 'ok' as const, lastChecked: new Date() };
  }

  async getQualifiedStaff(level: string, locationId: string): Promise<StaffInfo[]> {
    // Mock: returns from Prisma DB (real impl would call HRMS API)
    return [];
  }

  async validateCertifications(staffId: string): Promise<{ valid: boolean; expiry: Date | null }> {
    // Mock: always valid, expiry in 6 months
    return { valid: true, expiry: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000) };
  }

  async submitWorkHours(staffId: string, orderId: string, hours: number): Promise<boolean> {
    // Mock: always succeeds
    return true;
  }

  async getTrainingStatus(staffId: string): Promise<{ completed: boolean; lastTraining: Date | null }> {
    return { completed: true, lastTraining: new Date() };
  }
}

export const hrmsConnector = new MockHRMSConnector();
