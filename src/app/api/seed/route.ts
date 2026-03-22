import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { addHours, addMinutes, startOfDay } from 'date-fns';

export async function POST() {
  // Clear existing data
  await prisma.auditLog.deleteMany();
  await prisma.workLog.deleteMany();
  await prisma.fuelingTicket.deleteMany();
  await prisma.dispatchAssignment.deleteMany();
  await prisma.fuelingOrder.deleteMany();
  await prisma.flightTracking.deleteMany();
  await prisma.customerRequest.deleteMany();
  await prisma.fuelInventory.deleteMany();
  await prisma.vehicleInspection.deleteMany();
  await prisma.parkingBay.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.staff.deleteMany();
  await prisma.flightSchedule.deleteMany();
  await prisma.location.deleteMany();

  const today = startOfDay(new Date());

  // Locations
  const tsn = await prisma.location.create({
    data: { name: 'Tân Sơn Nhất', icaoCode: 'VVTS', lat: 10.8189, lng: 106.6519 },
  });
  const dad = await prisma.location.create({
    data: { name: 'Đà Nẵng', icaoCode: 'VVDN', lat: 16.0439, lng: 108.1994 },
  });

  // Staff
  const staffData = [
    { employeeCode: 'NV001', name: 'Nguyễn Văn An', level: 'LEVEL_2', locationId: tsn.id, phone: '0901234501' },
    { employeeCode: 'NV002', name: 'Trần Thị Bình', level: 'LEVEL_1', locationId: tsn.id, phone: '0901234502' },
    { employeeCode: 'NV003', name: 'Lê Hoàng Cường', level: 'LEVEL_2', locationId: tsn.id, phone: '0901234503' },
    { employeeCode: 'NV004', name: 'Phạm Minh Đức', level: 'LEVEL_1', locationId: tsn.id, phone: '0901234504' },
    { employeeCode: 'NV005', name: 'Hoàng Thị Em', level: 'LEVEL_1', locationId: tsn.id, phone: '0901234505' },
    { employeeCode: 'NV006', name: 'Võ Thanh Phong', level: 'LEVEL_2', locationId: dad.id, phone: '0901234506' },
    { employeeCode: 'NV007', name: 'Đặng Quốc Gia', level: 'LEVEL_1', locationId: dad.id, phone: '0901234507' },
    { employeeCode: 'NV008', name: 'Bùi Thanh Hải', level: 'LEVEL_1', locationId: dad.id, phone: '0901234508' },
  ];
  await prisma.staff.createMany({ data: staffData.map((s) => ({ ...s, certExpiry: addHours(today, 24 * 180), active: true })) });

  // Vehicles
  const vehicleData = [
    { name: 'Xe Bồn 01', plateNumber: '51C-12345', type: 'TANKER_TRUCK', fuelType: 'JET_A1', locationId: tsn.id, capacity: 20000, lat: 10.8195, lng: 106.6525 },
    { name: 'Xe Bồn 02', plateNumber: '51C-12346', type: 'TANKER_TRUCK', fuelType: 'JET_A1', locationId: tsn.id, capacity: 20000, lat: 10.8192, lng: 106.6530 },
    { name: 'Xe Hydrant 01', plateNumber: '51C-12347', type: 'HYDRANT_DISPENSER', fuelType: 'JET_A1', locationId: tsn.id, capacity: 0, lat: 10.8188, lng: 106.6522 },
    { name: 'Xe Bồn 03', plateNumber: '43C-56789', type: 'TANKER_TRUCK', fuelType: 'JET_A1', locationId: dad.id, capacity: 15000, lat: 16.0445, lng: 108.2000 },
    { name: 'Xe Hydrant 02', plateNumber: '43C-56790', type: 'HYDRANT_DISPENSER', fuelType: 'JET_A1', locationId: dad.id, capacity: 0, lat: 16.0438, lng: 108.1998 },
  ];
  const vehicles = [];
  for (const v of vehicleData) {
    const vehicle = await prisma.vehicle.create({ data: { ...v, active: true, lastPing: new Date() } });
    vehicles.push(vehicle);

    // Inspections (first 4 pass, last 1 fails)
    await prisma.vehicleInspection.create({
      data: { vehicleId: vehicle.id, type: 'DAILY', status: vehicles.length <= 4 ? 'PASSED' : 'FAILED', inspector: 'Inspector A' },
    });

    // Fuel inventory
    if (v.type === 'TANKER_TRUCK') {
      await prisma.fuelInventory.create({
        data: { vehicleId: vehicle.id, currentLevel: v.capacity * 0.75, maxCapacity: v.capacity, fuelType: v.fuelType },
      });
    }
  }

  // Parking Bays
  const bayTypes = ['HYDRANT', 'HYDRANT', 'HYDRANT', 'HYDRANT', 'HYDRANT', 'REMOTE', 'REMOTE', 'REMOTE', 'REMOTE', 'REMOTE'];
  for (let i = 1; i <= 10; i++) {
    await prisma.parkingBay.create({
      data: { locationId: tsn.id, bayNumber: `A${i}`, bayType: bayTypes[i - 1], lat: 10.8189 + i * 0.0002, lng: 106.6519 + i * 0.0001 },
    });
  }
  for (let i = 1; i <= 10; i++) {
    await prisma.parkingBay.create({
      data: { locationId: dad.id, bayNumber: `B${i}`, bayType: bayTypes[i - 1], lat: 16.0439 + i * 0.0002, lng: 108.1994 + i * 0.0001 },
    });
  }

  // Flight Schedules
  const flightData = [
    { flightNumber: 'VN100', airline: 'Vietnam Airlines', flightType: 'FIXED', fuelingLevel: 'LEVEL_1', origin: 'VVNB', destination: 'VVTS', scheduledArrival: addHours(today, 6), scheduledDeparture: addHours(today, 8), estimatedFuelKg: 8000, locationId: tsn.id },
    { flightNumber: 'VN200', airline: 'Vietnam Airlines', flightType: 'FIXED', fuelingLevel: 'LEVEL_1', origin: 'VVTS', destination: 'VVDN', scheduledArrival: addHours(today, 7), scheduledDeparture: addHours(today, 9), estimatedFuelKg: 5000, locationId: tsn.id },
    { flightNumber: 'VJ301', airline: 'VietJet Air', flightType: 'FIXED', fuelingLevel: 'LEVEL_1', origin: 'VVNB', destination: 'VVTS', scheduledArrival: addHours(today, 8), scheduledDeparture: addHours(today, 10), estimatedFuelKg: 7500, locationId: tsn.id },
    { flightNumber: 'QH450', airline: 'Bamboo Airways', flightType: 'CHARTER', fuelingLevel: 'LEVEL_1', origin: 'ZKPY', destination: 'VVTS', scheduledArrival: addHours(today, 10), scheduledDeparture: addHours(today, 14), estimatedFuelKg: 15000, locationId: tsn.id },
    { flightNumber: 'SQ178', airline: 'Singapore Airlines', flightType: 'VIP', fuelingLevel: 'LEVEL_2', origin: 'WSSS', destination: 'VVTS', scheduledArrival: addHours(today, 11), scheduledDeparture: addHours(today, 15), estimatedFuelKg: 25000, locationId: tsn.id },
    { flightNumber: 'CX772', airline: 'Cathay Pacific', flightType: 'SEASONAL', fuelingLevel: 'LEVEL_2', origin: 'VHHH', destination: 'VVTS', scheduledArrival: addHours(today, 12), scheduledDeparture: addHours(today, 16), estimatedFuelKg: 20000, locationId: tsn.id },
    { flightNumber: 'KE682', airline: 'Korean Air', flightType: 'FIXED', fuelingLevel: 'LEVEL_2', origin: 'RKSI', destination: 'VVTS', scheduledArrival: addHours(today, 14), scheduledDeparture: addHours(today, 18), estimatedFuelKg: 22000, locationId: tsn.id },
    { flightNumber: 'VN500', airline: 'Vietnam Airlines', flightType: 'FIXED', fuelingLevel: 'LEVEL_1', origin: 'VVNB', destination: 'VVDN', scheduledArrival: addHours(today, 7), scheduledDeparture: addHours(today, 9), estimatedFuelKg: 6000, locationId: dad.id },
    { flightNumber: 'VJ601', airline: 'VietJet Air', flightType: 'FIXED', fuelingLevel: 'LEVEL_1', origin: 'VVTS', destination: 'VVDN', scheduledArrival: addHours(today, 9), scheduledDeparture: addHours(today, 11), estimatedFuelKg: 5500, locationId: dad.id },
    { flightNumber: 'TW880', airline: 'Private Charter', flightType: 'VIP', fuelingLevel: 'LEVEL_2', origin: 'VTBS', destination: 'VVDN', scheduledArrival: addHours(today, 13), scheduledDeparture: addHours(today, 17), estimatedFuelKg: 18000, locationId: dad.id },
  ];

  for (const f of flightData) {
    const flight = await prisma.flightSchedule.create({ data: { ...f, fuelType: 'JET_A1', aircraftType: 'A320' } });

    // Flight tracking
    await prisma.flightTracking.create({
      data: { flightId: flight.id, source: 'AIRPORT_FIS', status: 'SCHEDULED', eta: f.scheduledArrival, bay: `A${Math.floor(Math.random() * 10) + 1}` },
    });
  }

  // Customer Requests
  const requestData = [
    { channel: 'ZALO', senderName: 'Nguyễn Công ty ABC', content: 'Cần nạp 5000L JET A-1 cho chuyến bay riêng lúc 14:00', flightRef: 'ABC-001' },
    { channel: 'PHONE', senderName: 'Trần Hưng - VietJet', content: 'Yêu cầu nạp thêm fuel cho VJ301, tăng từ 7500 lên 9000kg', flightRef: 'VJ301' },
    { channel: 'EMAIL', senderName: 'ops@koreanair.com', content: 'Fuel uplift request for KE682, 22000kg JET A-1', flightRef: 'KE682' },
    { channel: 'ZALO', senderName: 'Lý Quản lý - Bamboo', content: 'Xác nhận charter QH450 vẫn đúng giờ, fuel 15000kg', flightRef: 'QH450' },
    { channel: 'PHONE', senderName: 'Dispatch Đà Nẵng', content: 'Cần bổ sung 1 xe bồn cho ca chiều', senderContact: '0905111222' },
  ];
  await prisma.customerRequest.createMany({ data: requestData });

  // Count created data
  const counts = {
    locations: await prisma.location.count(),
    flights: await prisma.flightSchedule.count(),
    staff: await prisma.staff.count(),
    vehicles: await prisma.vehicle.count(),
    parkingBays: await prisma.parkingBay.count(),
    requests: await prisma.customerRequest.count(),
    inspections: await prisma.vehicleInspection.count(),
    fuelInventory: await prisma.fuelInventory.count(),
  };

  return NextResponse.json({ message: 'Seed data created', data: counts });
}
