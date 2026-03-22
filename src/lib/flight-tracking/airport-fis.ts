export interface BayAssignment {
  flightNumber: string;
  bay: string;
  bayType: 'HYDRANT' | 'REMOTE';
}

class MockAirportFIS {
  name = 'Airport FIS';

  async getARRBoard(icaoCode: string) {
    return { icaoCode, flights: [] };
  }

  async getDEPBoard(icaoCode: string) {
    return { icaoCode, flights: [] };
  }

  async getParkingBayAssignment(flightNumber: string): Promise<BayAssignment | null> {
    return null;
  }
}

export const airportFIS = new MockAirportFIS();
