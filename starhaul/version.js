// Use numeric ordering so, for example, 2.10.0 follows 2.9.0. A release
// can be published to Pages without changing the multiplayer API version.
export function versionRank(value) {
  if (typeof value !== "string" || !/^[1-9]\d{0,3}(?:\.(?:0|[1-9]\d{0,3})){2}$/.test(value)) return 0;
  return value.split(".").reduce((rank, n) => rank * 10000 + Number(n), 0);
}
