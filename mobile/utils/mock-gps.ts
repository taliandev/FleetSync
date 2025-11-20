// Mock GPS data for testing navigation without moving

export type MockGPSPoint = {
	latitude: number;
	longitude: number;
	speed: number; // m/s
	heading: number; // degrees 0-360
	timestamp: number;
};

export type MockRoute = {
	name: string;
	description: string;
	waypoints: MockGPSPoint[];
};

// Route 1: TPHCM → Đà Nẵng → Hà Nội (Following Highway 1A)
const routeNorthSouth: MockRoute = {
	name: 'TPHCM → Đà Nẵng → Hà Nội',
	description: 'Tuyến đường dài xuyên Việt theo QL1A',
	waypoints: [
		// TPHCM - Start (District 1)
		{ latitude: 10.7729, longitude: 106.6980, speed: 0, heading: 0, timestamp: 0 },
		{ latitude: 10.7829, longitude: 106.7080, speed: 10, heading: 45, timestamp: 20 },
		{ latitude: 10.7929, longitude: 106.7180, speed: 15, heading: 45, timestamp: 40 },
		{ latitude: 10.8029, longitude: 106.7280, speed: 20, heading: 45, timestamp: 60 },
		{ latitude: 10.8129, longitude: 106.7380, speed: 22, heading: 40, timestamp: 80 },
		{ latitude: 10.8229, longitude: 106.7480, speed: 25, heading: 40, timestamp: 100 },
		
		// Leaving TPHCM - Highway 1A North
		{ latitude: 10.8429, longitude: 106.7680, speed: 25, heading: 35, timestamp: 120 },
		{ latitude: 10.8729, longitude: 106.7980, speed: 25, heading: 35, timestamp: 140 },
		{ latitude: 10.9129, longitude: 106.8380, speed: 25, heading: 35, timestamp: 160 },
		{ latitude: 10.9629, longitude: 106.8880, speed: 25, heading: 35, timestamp: 180 },
		
		// Đồng Nai Province
		{ latitude: 11.0629, longitude: 106.9880, speed: 25, heading: 30, timestamp: 220 },
		{ latitude: 11.1629, longitude: 107.0880, speed: 25, heading: 30, timestamp: 260 },
		{ latitude: 11.2629, longitude: 107.1880, speed: 25, heading: 30, timestamp: 300 },
		{ latitude: 11.3629, longitude: 107.2880, speed: 25, heading: 30, timestamp: 340 },
		
		// Bình Thuận Province
		{ latitude: 11.5629, longitude: 107.4880, speed: 25, heading: 28, timestamp: 380 },
		{ latitude: 11.7629, longitude: 107.6880, speed: 25, heading: 28, timestamp: 420 },
		{ latitude: 11.9629, longitude: 107.8880, speed: 25, heading: 25, timestamp: 460 },
		
		// Khánh Hòa Province (Nha Trang area)
		{ latitude: 12.2629, longitude: 108.1880, speed: 25, heading: 25, timestamp: 500 },
		{ latitude: 12.5629, longitude: 108.4880, speed: 25, heading: 22, timestamp: 540 },
		{ latitude: 12.8629, longitude: 108.7880, speed: 25, heading: 20, timestamp: 580 },
		
		// Phú Yên Province
		{ latitude: 13.1629, longitude: 109.0880, speed: 25, heading: 18, timestamp: 620 },
		{ latitude: 13.4629, longitude: 109.2880, speed: 25, heading: 15, timestamp: 660 },
		{ latitude: 13.7629, longitude: 109.4380, speed: 25, heading: 12, timestamp: 700 },
		
		// Bình Định Province
		{ latitude: 14.0629, longitude: 109.5380, speed: 25, heading: 10, timestamp: 740 },
		{ latitude: 14.3629, longitude: 109.6380, speed: 25, heading: 8, timestamp: 780 },
		{ latitude: 14.6629, longitude: 109.7180, speed: 25, heading: 5, timestamp: 820 },
		
		// Approaching Đà Nẵng
		{ latitude: 14.9629, longitude: 109.7880, speed: 25, heading: 3, timestamp: 860 },
		{ latitude: 15.2629, longitude: 109.8580, speed: 25, heading: 0, timestamp: 900 },
		{ latitude: 15.5629, longitude: 109.9180, speed: 25, heading: 358, timestamp: 940 },
		{ latitude: 15.8629, longitude: 109.9780, speed: 22, heading: 355, timestamp: 980 },
		{ latitude: 16.0544, longitude: 110.0380, speed: 18, heading: 350, timestamp: 1020 },
		
		// Đà Nẵng - Rest Stop
		{ latitude: 16.0644, longitude: 108.2122, speed: 12, heading: 270, timestamp: 1060 },
		{ latitude: 16.0644, longitude: 108.2122, speed: 5, heading: 0, timestamp: 1080 },
		{ latitude: 16.0644, longitude: 108.2122, speed: 0, heading: 0, timestamp: 1100 }, // Stop
		{ latitude: 16.0644, longitude: 108.2122, speed: 0, heading: 0, timestamp: 1280 }, // Rest 3 min
		
		// Leaving Đà Nẵng - Continue North
		{ latitude: 16.0744, longitude: 108.2222, speed: 8, heading: 350, timestamp: 1300 },
		{ latitude: 16.0944, longitude: 108.2322, speed: 15, heading: 350, timestamp: 1320 },
		{ latitude: 16.1244, longitude: 108.2422, speed: 22, heading: 348, timestamp: 1340 },
		{ latitude: 16.1644, longitude: 108.2522, speed: 25, heading: 345, timestamp: 1360 },
		
		// Quảng Nam Province
		{ latitude: 16.2644, longitude: 108.2422, speed: 25, heading: 340, timestamp: 1400 },
		{ latitude: 16.4644, longitude: 108.2122, speed: 25, heading: 335, timestamp: 1440 },
		{ latitude: 16.6644, longitude: 108.1722, speed: 25, heading: 330, timestamp: 1480 },
		
		// Quảng Ngãi Province
		{ latitude: 16.9644, longitude: 108.1022, speed: 25, heading: 325, timestamp: 1520 },
		{ latitude: 17.2644, longitude: 108.0122, speed: 25, heading: 320, timestamp: 1560 },
		{ latitude: 17.5644, longitude: 107.9022, speed: 25, heading: 315, timestamp: 1600 },
		
		// Quảng Trị Province
		{ latitude: 17.8644, longitude: 107.7722, speed: 25, heading: 310, timestamp: 1640 },
		{ latitude: 18.1644, longitude: 107.6222, speed: 25, heading: 305, timestamp: 1680 },
		{ latitude: 18.4644, longitude: 107.4522, speed: 25, heading: 300, timestamp: 1720 },
		
		// Nghệ An Province
		{ latitude: 18.7644, longitude: 107.2622, speed: 25, heading: 295, timestamp: 1760 },
		{ latitude: 19.0644, longitude: 107.0522, speed: 25, heading: 290, timestamp: 1800 },
		{ latitude: 19.3644, longitude: 106.8222, speed: 25, heading: 285, timestamp: 1840 },
		
		// Thanh Hóa Province
		{ latitude: 19.6644, longitude: 106.5722, speed: 25, heading: 280, timestamp: 1880 },
		{ latitude: 19.9644, longitude: 106.3022, speed: 25, heading: 275, timestamp: 1920 },
		{ latitude: 20.2644, longitude: 106.0122, speed: 25, heading: 270, timestamp: 1960 },
		
		// Approaching Hà Nội
		{ latitude: 20.5644, longitude: 105.7022, speed: 25, heading: 265, timestamp: 2000 },
		{ latitude: 20.7644, longitude: 105.5522, speed: 22, heading: 260, timestamp: 2040 },
		{ latitude: 20.9144, longitude: 105.4522, speed: 18, heading: 255, timestamp: 2080 },
		
		// Entering Hà Nội
		{ latitude: 20.9844, longitude: 105.3822, speed: 15, heading: 250, timestamp: 2120 },
		{ latitude: 21.0144, longitude: 105.3322, speed: 12, heading: 245, timestamp: 2160 },
		{ latitude: 21.0285, longitude: 105.8342, speed: 10, heading: 90, timestamp: 2200 },
		
		// Hà Nội - Destination
		{ latitude: 21.0285, longitude: 105.8442, speed: 8, heading: 90, timestamp: 2220 },
		{ latitude: 21.0285, longitude: 105.8542, speed: 5, heading: 90, timestamp: 2240 },
		{ latitude: 21.0285, longitude: 105.8542, speed: 0, heading: 0, timestamp: 2260 },
	],
};

// Route 2: TPHCM City Tour (Short distance for quick demo)
// Following real streets in TPHCM
const routeCityTour: MockRoute = {
	name: 'TPHCM City Tour',
	description: 'Tuyến ngắn trong thành phố theo đường thực tế',
	waypoints: [
		// Bến Thành Market - Start
		{ latitude: 10.7729, longitude: 106.6980, speed: 0, heading: 0, timestamp: 0 },
		{ latitude: 10.7732, longitude: 106.6983, speed: 5, heading: 45, timestamp: 5 },
		{ latitude: 10.7735, longitude: 106.6986, speed: 8, heading: 45, timestamp: 10 },
		
		// Đường Lê Lợi
		{ latitude: 10.7740, longitude: 106.6990, speed: 10, heading: 50, timestamp: 15 },
		{ latitude: 10.7745, longitude: 106.6993, speed: 12, heading: 50, timestamp: 20 },
		{ latitude: 10.7750, longitude: 106.6996, speed: 12, heading: 50, timestamp: 25 },
		{ latitude: 10.7755, longitude: 106.6999, speed: 12, heading: 50, timestamp: 30 },
		{ latitude: 10.7760, longitude: 106.7002, speed: 10, heading: 50, timestamp: 35 },
		
		// Gần Nhà Thờ Đức Bà
		{ latitude: 10.7765, longitude: 106.7005, speed: 8, heading: 50, timestamp: 40 },
		{ latitude: 10.7770, longitude: 106.7008, speed: 8, heading: 50, timestamp: 45 },
		{ latitude: 10.7775, longitude: 106.7010, speed: 8, heading: 45, timestamp: 50 },
		{ latitude: 10.7780, longitude: 106.7012, speed: 6, heading: 40, timestamp: 55 },
		
		// Đến Nhà Thờ Đức Bà
		{ latitude: 10.7797, longitude: 106.6991, speed: 5, heading: 350, timestamp: 65 },
		{ latitude: 10.7797, longitude: 106.6991, speed: 0, heading: 0, timestamp: 75 }, // Dừng 10s
		
		// Rẽ sang Đường Đồng Khởi
		{ latitude: 10.7795, longitude: 106.6993, speed: 5, heading: 180, timestamp: 85 },
		{ latitude: 10.7790, longitude: 106.6995, speed: 8, heading: 180, timestamp: 90 },
		{ latitude: 10.7785, longitude: 106.6997, speed: 10, heading: 180, timestamp: 95 },
		{ latitude: 10.7780, longitude: 106.6999, speed: 12, heading: 180, timestamp: 100 },
		{ latitude: 10.7775, longitude: 106.7001, speed: 12, heading: 180, timestamp: 105 },
		{ latitude: 10.7770, longitude: 106.7003, speed: 12, heading: 180, timestamp: 110 },
		{ latitude: 10.7765, longitude: 106.7005, speed: 10, heading: 180, timestamp: 115 },
		
		// Đường Nguyễn Huệ
		{ latitude: 10.7760, longitude: 106.7007, speed: 8, heading: 200, timestamp: 120 },
		{ latitude: 10.7755, longitude: 106.7005, speed: 8, heading: 200, timestamp: 125 },
		{ latitude: 10.7750, longitude: 106.7003, speed: 10, heading: 200, timestamp: 130 },
		{ latitude: 10.7745, longitude: 106.7001, speed: 10, heading: 200, timestamp: 135 },
		{ latitude: 10.7740, longitude: 106.6999, speed: 10, heading: 200, timestamp: 140 },
		
		// Gần Dinh Độc Lập - Đường Nam Kỳ Khởi Nghĩa
		{ latitude: 10.7735, longitude: 106.6995, speed: 12, heading: 220, timestamp: 145 },
		{ latitude: 10.7732, longitude: 106.6990, speed: 12, heading: 240, timestamp: 150 },
		{ latitude: 10.7730, longitude: 106.6985, speed: 10, heading: 250, timestamp: 155 },
		{ latitude: 10.7728, longitude: 106.6980, speed: 8, heading: 260, timestamp: 160 },
		
		// Về Bến Thành
		{ latitude: 10.7729, longitude: 106.6980, speed: 5, heading: 270, timestamp: 165 },
		{ latitude: 10.7729, longitude: 106.6980, speed: 0, heading: 0, timestamp: 170 },
	],
};

// Route 3: Đà Nẵng → Hà Nội (Following Highway 1A North)
const routeDanangHanoi: MockRoute = {
	name: 'Đà Nẵng → Hà Nội',
	description: 'Tuyến Bắc Trung theo QL1A, khoảng 760km',
	waypoints: [
		// Đà Nẵng - Start (Sơn Trà District)
		{ latitude: 16.0544, longitude: 108.2380, speed: 0, heading: 0, timestamp: 0 },
		{ latitude: 16.0594, longitude: 108.2330, speed: 8, heading: 320, timestamp: 10 },
		{ latitude: 16.0644, longitude: 108.2280, speed: 15, heading: 320, timestamp: 20 },
		{ latitude: 16.0694, longitude: 108.2230, speed: 20, heading: 320, timestamp: 30 },
		{ latitude: 16.0744, longitude: 108.2180, speed: 22, heading: 320, timestamp: 40 },
		
		// Leaving Đà Nẵng - Highway 1A North
		{ latitude: 16.0844, longitude: 108.2080, speed: 25, heading: 318, timestamp: 50 },
		{ latitude: 16.0994, longitude: 108.1930, speed: 25, heading: 315, timestamp: 70 },
		{ latitude: 16.1194, longitude: 108.1730, speed: 25, heading: 315, timestamp: 90 },
		{ latitude: 16.1444, longitude: 108.1480, speed: 25, heading: 315, timestamp: 110 },
		
		// Quảng Nam Province
		{ latitude: 16.1944, longitude: 108.0980, speed: 25, heading: 312, timestamp: 150 },
		{ latitude: 16.2544, longitude: 108.0380, speed: 25, heading: 310, timestamp: 190 },
		{ latitude: 16.3244, longitude: 107.9680, speed: 25, heading: 308, timestamp: 230 },
		{ latitude: 16.4044, longitude: 107.8880, speed: 25, heading: 305, timestamp: 270 },
		
		// Quảng Ngãi Province
		{ latitude: 16.5044, longitude: 107.7880, speed: 25, heading: 302, timestamp: 310 },
		{ latitude: 16.6144, longitude: 107.6780, speed: 25, heading: 300, timestamp: 350 },
		{ latitude: 16.7344, longitude: 107.5580, speed: 25, heading: 298, timestamp: 390 },
		{ latitude: 16.8644, longitude: 107.4280, speed: 25, heading: 295, timestamp: 430 },
		
		// Bình Định Province
		{ latitude: 17.0044, longitude: 107.2880, speed: 25, heading: 292, timestamp: 470 },
		{ latitude: 17.1544, longitude: 107.1380, speed: 25, heading: 290, timestamp: 510 },
		{ latitude: 17.3144, longitude: 106.9780, speed: 25, heading: 288, timestamp: 550 },
		
		// Phú Yên Province
		{ latitude: 17.4844, longitude: 106.8080, speed: 25, heading: 285, timestamp: 590 },
		{ latitude: 17.6644, longitude: 106.6280, speed: 25, heading: 282, timestamp: 630 },
		{ latitude: 17.8544, longitude: 106.4380, speed: 25, heading: 280, timestamp: 670 },
		
		// Quảng Trị Province - DMZ area
		{ latitude: 18.0544, longitude: 106.2380, speed: 25, heading: 278, timestamp: 710 },
		{ latitude: 18.2644, longitude: 106.0280, speed: 25, heading: 275, timestamp: 750 },
		{ latitude: 18.4844, longitude: 105.8080, speed: 25, heading: 272, timestamp: 790 },
		
		// Hà Tĩnh Province
		{ latitude: 18.7144, longitude: 105.5780, speed: 25, heading: 270, timestamp: 830 },
		{ latitude: 18.9544, longitude: 105.3380, speed: 25, heading: 268, timestamp: 870 },
		{ latitude: 19.2044, longitude: 105.0880, speed: 25, heading: 265, timestamp: 910 },
		
		// Nghệ An Province (Vinh city area)
		{ latitude: 19.4644, longitude: 104.8280, speed: 25, heading: 262, timestamp: 950 },
		{ latitude: 19.7344, longitude: 104.5580, speed: 25, heading: 260, timestamp: 990 },
		{ latitude: 20.0144, longitude: 104.2780, speed: 25, heading: 258, timestamp: 1030 },
		
		// Rest stop near Vinh
		{ latitude: 20.1144, longitude: 104.1780, speed: 15, heading: 255, timestamp: 1070 },
		{ latitude: 20.1244, longitude: 104.1680, speed: 8, heading: 255, timestamp: 1090 },
		{ latitude: 20.1244, longitude: 104.1680, speed: 0, heading: 0, timestamp: 1100 }, // Stop
		{ latitude: 20.1244, longitude: 104.1680, speed: 0, heading: 0, timestamp: 1280 }, // Rest 3 min
		
		// Continue after rest
		{ latitude: 20.1344, longitude: 104.1580, speed: 10, heading: 255, timestamp: 1300 },
		{ latitude: 20.1494, longitude: 104.1430, speed: 20, heading: 255, timestamp: 1320 },
		{ latitude: 20.1694, longitude: 104.1230, speed: 25, heading: 255, timestamp: 1340 },
		
		// Thanh Hóa Province
		{ latitude: 20.2944, longitude: 103.9980, speed: 25, heading: 252, timestamp: 1380 },
		{ latitude: 20.4294, longitude: 103.8630, speed: 25, heading: 250, timestamp: 1420 },
		{ latitude: 20.5744, longitude: 103.7180, speed: 25, heading: 248, timestamp: 1460 },
		{ latitude: 20.7294, longitude: 103.5630, speed: 25, heading: 245, timestamp: 1500 },
		
		// Ninh Bình Province
		{ latitude: 20.8944, longitude: 103.3980, speed: 25, heading: 242, timestamp: 1540 },
		{ latitude: 21.0694, longitude: 103.2230, speed: 25, heading: 240, timestamp: 1580 },
		{ latitude: 21.2544, longitude: 103.0380, speed: 25, heading: 238, timestamp: 1620 },
		
		// Nam Định Province
		{ latitude: 21.4494, longitude: 102.8430, speed: 25, heading: 235, timestamp: 1660 },
		{ latitude: 21.6544, longitude: 102.6380, speed: 25, heading: 232, timestamp: 1700 },
		{ latitude: 21.8694, longitude: 102.4230, speed: 25, heading: 230, timestamp: 1740 },
		
		// Approaching Hà Nội
		{ latitude: 22.0944, longitude: 102.1980, speed: 25, heading: 228, timestamp: 1780 },
		{ latitude: 22.3294, longitude: 101.9630, speed: 25, heading: 225, timestamp: 1820 },
		{ latitude: 22.5744, longitude: 101.7180, speed: 22, heading: 222, timestamp: 1860 },
		
		// Entering Hà Nội outskirts
		{ latitude: 22.7294, longitude: 101.5630, speed: 20, heading: 220, timestamp: 1900 },
		{ latitude: 22.8544, longitude: 101.4380, speed: 18, heading: 218, timestamp: 1940 },
		{ latitude: 22.9594, longitude: 101.3330, speed: 15, heading: 215, timestamp: 1980 },
		
		// Hà Nội city approach - adjust coordinates to actual Hanoi
		{ latitude: 21.0944, longitude: 105.7230, speed: 15, heading: 90, timestamp: 2020 },
		{ latitude: 21.0794, longitude: 105.7580, speed: 12, heading: 90, timestamp: 2060 },
		{ latitude: 21.0644, longitude: 105.7930, speed: 10, heading: 90, timestamp: 2100 },
		
		// Entering Hà Nội center
		{ latitude: 21.0494, longitude: 105.8180, speed: 10, heading: 90, timestamp: 2140 },
		{ latitude: 21.0394, longitude: 105.8330, speed: 8, heading: 90, timestamp: 2180 },
		{ latitude: 21.0335, longitude: 105.8442, speed: 6, heading: 90, timestamp: 2220 },
		
		// Hà Nội - Destination (Hoàn Kiếm area)
		{ latitude: 21.0285, longitude: 105.8542, speed: 5, heading: 90, timestamp: 2260 },
		{ latitude: 21.0285, longitude: 105.8542, speed: 0, heading: 0, timestamp: 2280 },
	],
};

// Route 4: Hà Nội → Hải Phòng (Following Highway 5B)
const routeHanoiHaiphong: MockRoute = {
	name: 'Hà Nội → Hải Phòng',
	description: 'Cao tốc Hà Nội - Hải Phòng theo QL5B',
	waypoints: [
		// Hà Nội - Start (Long Biên area)
		{ latitude: 21.0285, longitude: 105.8542, speed: 0, heading: 0, timestamp: 0 },
		{ latitude: 21.0285, longitude: 105.8592, speed: 8, heading: 90, timestamp: 10 },
		{ latitude: 21.0285, longitude: 105.8642, speed: 15, heading: 90, timestamp: 20 },
		{ latitude: 21.0285, longitude: 105.8692, speed: 20, heading: 90, timestamp: 30 },
		{ latitude: 21.0285, longitude: 105.8742, speed: 22, heading: 90, timestamp: 40 },
		
		// Entering highway
		{ latitude: 21.0285, longitude: 105.8842, speed: 25, heading: 92, timestamp: 50 },
		{ latitude: 21.0280, longitude: 105.8942, speed: 28, heading: 95, timestamp: 60 },
		{ latitude: 21.0275, longitude: 105.9142, speed: 28, heading: 95, timestamp: 80 },
		{ latitude: 21.0270, longitude: 105.9342, speed: 28, heading: 95, timestamp: 100 },
		{ latitude: 21.0265, longitude: 105.9542, speed: 28, heading: 95, timestamp: 120 },
		
		// Highway - steady speed
		{ latitude: 21.0260, longitude: 105.9742, speed: 28, heading: 95, timestamp: 140 },
		{ latitude: 21.0255, longitude: 105.9942, speed: 28, heading: 95, timestamp: 160 },
		{ latitude: 21.0250, longitude: 106.0142, speed: 28, heading: 95, timestamp: 180 },
		{ latitude: 21.0245, longitude: 106.0342, speed: 28, heading: 95, timestamp: 200 },
		{ latitude: 21.0240, longitude: 106.0542, speed: 28, heading: 95, timestamp: 220 },
		{ latitude: 21.0235, longitude: 106.0742, speed: 28, heading: 95, timestamp: 240 },
		{ latitude: 21.0230, longitude: 106.0942, speed: 28, heading: 98, timestamp: 260 },
		
		// Mid-way
		{ latitude: 21.0220, longitude: 106.1142, speed: 28, heading: 100, timestamp: 280 },
		{ latitude: 21.0210, longitude: 106.1342, speed: 28, heading: 100, timestamp: 300 },
		{ latitude: 21.0200, longitude: 106.1542, speed: 28, heading: 100, timestamp: 320 },
		{ latitude: 21.0190, longitude: 106.1742, speed: 28, heading: 100, timestamp: 340 },
		{ latitude: 21.0180, longitude: 106.1942, speed: 28, heading: 100, timestamp: 360 },
		{ latitude: 21.0170, longitude: 106.2142, speed: 28, heading: 102, timestamp: 380 },
		{ latitude: 21.0160, longitude: 106.2342, speed: 28, heading: 102, timestamp: 400 },
		{ latitude: 21.0150, longitude: 106.2542, speed: 28, heading: 102, timestamp: 420 },
		
		// Approaching Hải Phòng
		{ latitude: 21.0130, longitude: 106.2742, speed: 28, heading: 105, timestamp: 440 },
		{ latitude: 21.0100, longitude: 106.2942, speed: 28, heading: 105, timestamp: 460 },
		{ latitude: 21.0070, longitude: 106.3142, speed: 28, heading: 105, timestamp: 480 },
		{ latitude: 21.0030, longitude: 106.3342, speed: 28, heading: 108, timestamp: 500 },
		{ latitude: 20.9980, longitude: 106.3542, speed: 28, heading: 110, timestamp: 520 },
		{ latitude: 20.9920, longitude: 106.3742, speed: 28, heading: 110, timestamp: 540 },
		{ latitude: 20.9850, longitude: 106.3942, speed: 25, heading: 110, timestamp: 560 },
		
		// Exiting highway - slowing down
		{ latitude: 20.9770, longitude: 106.4142, speed: 25, heading: 110, timestamp: 580 },
		{ latitude: 20.9680, longitude: 106.4342, speed: 22, heading: 110, timestamp: 600 },
		{ latitude: 20.9580, longitude: 106.4542, speed: 20, heading: 110, timestamp: 620 },
		{ latitude: 20.9470, longitude: 106.4742, speed: 18, heading: 110, timestamp: 640 },
		{ latitude: 20.9350, longitude: 106.4942, speed: 15, heading: 110, timestamp: 660 },
		
		// Entering Hải Phòng city
		{ latitude: 20.9220, longitude: 106.5142, speed: 15, heading: 110, timestamp: 680 },
		{ latitude: 20.9080, longitude: 106.5342, speed: 12, heading: 110, timestamp: 700 },
		{ latitude: 20.8930, longitude: 106.5542, speed: 12, heading: 110, timestamp: 720 },
		{ latitude: 20.8770, longitude: 106.5742, speed: 10, heading: 110, timestamp: 740 },
		{ latitude: 20.8645, longitude: 106.5942, speed: 10, heading: 110, timestamp: 760 },
		
		// City streets
		{ latitude: 20.8545, longitude: 106.6142, speed: 8, heading: 110, timestamp: 780 },
		{ latitude: 20.8480, longitude: 106.6342, speed: 8, heading: 110, timestamp: 800 },
		{ latitude: 20.8449, longitude: 106.6542, speed: 6, heading: 110, timestamp: 820 },
		
		// Destination
		{ latitude: 20.8449, longitude: 106.6681, speed: 5, heading: 90, timestamp: 840 },
		{ latitude: 20.8449, longitude: 106.6781, speed: 3, heading: 90, timestamp: 860 },
		{ latitude: 20.8449, longitude: 106.6881, speed: 0, heading: 0, timestamp: 880 },
	],
};

// Available routes
export const MOCK_ROUTES = {
	northSouth: routeNorthSouth,
	cityTour: routeCityTour,
	danangHanoi: routeDanangHanoi,
	hanoiHaiphong: routeHanoiHaiphong,
};

// Mock GPS State
class MockGPSSimulator {
	private currentRoute: MockRoute = routeCityTour; // Default to city tour for quick demo
	private currentProgress: number = 0; // 0 to 1
	private isPlaying: boolean = false;
	private playbackSpeed: number = 1; // 1x, 2x, 5x, etc.
	private lastUpdateTime: number = Date.now();
	
	setRoute(routeKey: keyof typeof MOCK_ROUTES) {
		this.currentRoute = MOCK_ROUTES[routeKey];
		this.currentProgress = 0;
	}
	
	setPlaybackSpeed(speed: number) {
		this.playbackSpeed = Math.max(0.1, Math.min(10, speed));
	}
	
	play() {
		this.isPlaying = true;
		this.lastUpdateTime = Date.now();
	}
	
	pause() {
		this.isPlaying = false;
	}
	
	reset() {
		this.currentProgress = 0;
		this.lastUpdateTime = Date.now();
	}
	
	setProgress(progress: number) {
		this.currentProgress = Math.max(0, Math.min(1, progress));
	}
	
	// Interpolate between two points
	private interpolate(p1: MockGPSPoint, p2: MockGPSPoint, t: number): MockGPSPoint {
		return {
			latitude: p1.latitude + (p2.latitude - p1.latitude) * t,
			longitude: p1.longitude + (p2.longitude - p1.longitude) * t,
			speed: p1.speed + (p2.speed - p1.speed) * t,
			heading: this.interpolateHeading(p1.heading, p2.heading, t),
			timestamp: Date.now(),
		};
	}
	
	// Interpolate heading (handle 360° wrap)
	private interpolateHeading(h1: number, h2: number, t: number): number {
		let diff = h2 - h1;
		if (diff > 180) diff -= 360;
		if (diff < -180) diff += 360;
		let result = h1 + diff * t;
		if (result < 0) result += 360;
		if (result >= 360) result -= 360;
		return result;
	}
	
	getCurrentLocation(): MockGPSPoint {
		if (!this.isPlaying) {
			// Return current position without updating
			return this.getLocationAtProgress(this.currentProgress);
		}
		
		// Update progress based on time elapsed
		const now = Date.now();
		const deltaTime = (now - this.lastUpdateTime) / 1000; // seconds
		this.lastUpdateTime = now;
		
		const waypoints = this.currentRoute.waypoints;
		const totalDuration = waypoints[waypoints.length - 1].timestamp;
		
		// Progress increment based on playback speed
		const progressIncrement = (deltaTime * this.playbackSpeed) / totalDuration;
		this.currentProgress += progressIncrement;
		
		// Loop back to start
		if (this.currentProgress >= 1) {
			this.currentProgress = 0;
		}
		
		return this.getLocationAtProgress(this.currentProgress);
	}
	
	private getLocationAtProgress(progress: number): MockGPSPoint {
		const waypoints = this.currentRoute.waypoints;
		const totalDuration = waypoints[waypoints.length - 1].timestamp;
		const targetTime = progress * totalDuration;
		
		// Find the two waypoints to interpolate between
		for (let i = 0; i < waypoints.length - 1; i++) {
			const p1 = waypoints[i];
			const p2 = waypoints[i + 1];
			
			if (targetTime >= p1.timestamp && targetTime <= p2.timestamp) {
				const segmentDuration = p2.timestamp - p1.timestamp;
				const segmentProgress = segmentDuration > 0 
					? (targetTime - p1.timestamp) / segmentDuration 
					: 0;
				return this.interpolate(p1, p2, segmentProgress);
			}
		}
		
		// Return last waypoint if we're at the end
		return { ...waypoints[waypoints.length - 1], timestamp: Date.now() };
	}
	
	getRouteInfo() {
		return {
			name: this.currentRoute.name,
			description: this.currentRoute.description,
			progress: this.currentProgress,
			isPlaying: this.isPlaying,
			playbackSpeed: this.playbackSpeed,
			waypointCount: this.currentRoute.waypoints.length,
		};
	}
	
	getAllWaypoints(): MockGPSPoint[] {
		return this.currentRoute.waypoints.map(wp => ({ ...wp, timestamp: Date.now() }));
	}
}

// Singleton instance
const simulator = new MockGPSSimulator();

// Export functions
export function getNextMockLocation(): MockGPSPoint {
	return simulator.getCurrentLocation();
}

export function resetMockGPS() {
	simulator.reset();
}

export function setMockRoute(routeKey: keyof typeof MOCK_ROUTES) {
	simulator.setRoute(routeKey);
}

export function playMockGPS() {
	simulator.play();
}

export function pauseMockGPS() {
	simulator.pause();
}

export function setMockPlaybackSpeed(speed: number) {
	simulator.setPlaybackSpeed(speed);
}

export function setMockProgress(progress: number) {
	simulator.setProgress(progress);
}

export function getMockRouteInfo() {
	return simulator.getRouteInfo();
}

export function getMockRouteWaypoints(): MockGPSPoint[] {
	return simulator.getAllWaypoints();
}

// Legacy compatibility
export function getMockLocationAtIndex(index: number): MockGPSPoint {
	const waypoints = simulator.getAllWaypoints();
	return waypoints[index % waypoints.length];
}

export function getMockRouteLength(): number {
	return simulator.getAllWaypoints().length;
}
