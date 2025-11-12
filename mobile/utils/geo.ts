export function haversineKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
	const R = 6371;
	const dLat = deg2rad(b.latitude - a.latitude);
	const dLon = deg2rad(b.longitude - a.longitude);
	const la1 = deg2rad(a.latitude);
	const la2 = deg2rad(b.latitude);
	const h =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(la1) * Math.cos(la2);
	const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
	return R * c;
}

function deg2rad(d: number) {
	return d * (Math.PI / 180);
}

export function pathDistanceKm(points: Array<{ latitude: number; longitude: number }>) {
	let sum = 0;
	for (let i = 1; i < points.length; i++) {
		sum += haversineKm(points[i - 1], points[i]);
	}
	return sum;
}


