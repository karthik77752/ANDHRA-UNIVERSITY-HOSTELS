export function sortRoomsNaturally(rooms) {
  return [...rooms].sort((a, b) => {
    if (a.block?.code && b.block?.code && a.block.code !== b.block.code) {
      return a.block.code.localeCompare(b.block.code, undefined, { numeric: true });
    }
    if (a.floor !== b.floor) {
      return a.floor - b.floor;
    }
    return String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, { numeric: true });
  });
}
