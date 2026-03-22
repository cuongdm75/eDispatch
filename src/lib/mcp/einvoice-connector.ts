import { MCPConnector } from './mcp-client';

interface AssignmentInfo {
  orderId: string;
  flightNumber: string;
  scheduledTime: string;
  estimatedFuelKg: number;
  locationCode: string;
}

interface FuelingResult {
  orderId: string;
  completed: boolean;
  volumeL15: number;
  completedAt: string;
  invoiceRef?: string;
}

class MockEInvoiceConnector implements MCPConnector {
  name = 'eInvoice';

  async connect() {}
  async disconnect() {}

  async healthCheck() {
    return { status: 'ok' as const, lastChecked: new Date() };
  }

  async pushAssignment(info: AssignmentInfo): Promise<{ accepted: boolean; refId: string }> {
    // Push fueling schedule to eInvoice system
    return { accepted: true, refId: `INV-${Date.now()}` };
  }

  async receiveFuelingResult(orderId: string): Promise<FuelingResult | null> {
    // Receive fueling completion result from eInvoice system
    // In mock: returns null (not yet completed)
    return null;
  }
}

export const einvoiceConnector = new MockEInvoiceConnector();
