// Furniture placement model. Coordinates are grid cells, independent of sprite dimensions.
export function createRoomLayout({width, height, doorway, furniture, placements, floorContains = () => true}) {
  const initial = structuredClone(placements);
  const positions = new Map(initial.map(item => [item.id, item]));
  function footprint(item) {
    const definition = furniture[item.kind];
    return {width: definition.width, height: definition.height};
  }
  function reachable(items) {
    const blocked = new Set();
    for (const item of items) {
      if (!furniture[item.kind].solid) continue;
      const size = footprint(item);
      for (let y = item.y; y < item.y + size.height; y++)
        for (let x = item.x; x < item.x + size.width; x++) blocked.add(x + ',' + y);
    }
    const seen = new Set();
    const queue = [doorway];
    for (let i = 0; i < queue.length; i++) {
      const point = queue[i], key = point.x + ',' + point.y;
      if (point.x < 0 || point.y < 0 || point.x >= width || point.y >= height ||
          seen.has(key) || blocked.has(key) || !floorContains(point)) continue;
      seen.add(key);
      queue.push({x:point.x+1,y:point.y},{x:point.x-1,y:point.y},
        {x:point.x,y:point.y+1},{x:point.x,y:point.y-1});
    }
    return seen;
  }
  function validate(items) {
    const occupied = new Set();
    for (const item of items) {
      if (!furniture[item.kind] || !Number.isInteger(item.x) || !Number.isInteger(item.y))
        return 'invalid';
      const size = footprint(item);
      if (item.x < 0 || item.y < 0 || item.x + size.width > width ||
          item.y + size.height > height) return 'outside';
      if (!furniture[item.kind].solid) continue;
      for (let y = item.y; y < item.y + size.height; y++)
        for (let x = item.x; x < item.x + size.width; x++) {
          const key = x + ',' + y;
          if (occupied.has(key)) return 'overlap';
          occupied.add(key);
        }
    }
    if (occupied.has(doorway.x + ',' + doorway.y)) return 'doorway';
    const paths = reachable(items);
    if (!paths.has(doorway.x + ',' + doorway.y)) return 'doorway';
    for (const item of items) {
      const access = furniture[item.kind].access;
      if (access && !paths.has((item.x + access.x) + ',' + (item.y + access.y)))
        return 'unreachable';
    }
    return null;
  }
  if (new Set(initial.map(item => item.id)).size !== initial.length || validate(initial))
    throw new Error('Invalid initial room layout');
  return {
    access(id) {
      const item = positions.get(id);
      const offset = item && furniture[item.kind].access;
      return offset ? {x:item.x + offset.x, y:item.y + offset.y} : null;
    },
    path(start, goal) {
      const walkable = reachable([...positions.values()]);
      const key = point => point.x + ',' + point.y;
      if (!walkable.has(key(start)) || !walkable.has(key(goal))) return null;
      const queue = [[start]], visited = new Set([key(start)]);
      for (let index = 0; index < queue.length; index++) {
        const route = queue[index], point = route[route.length - 1];
        if (key(point) === key(goal)) return structuredClone(route);
        const neighbors = [{x:point.x+1,y:point.y},{x:point.x-1,y:point.y},
          {x:point.x,y:point.y+1},{x:point.x,y:point.y-1}];
        for (const next of neighbors) {
          if (!walkable.has(key(next)) || visited.has(key(next))) continue;
          visited.add(key(next));
          queue.push([...route, next]);
        }
      }
      return null;
    },
    snapshot: () => structuredClone([...positions.values()]),
    move(id, x, y) {
      const item = positions.get(id);
      if (!item) return {ok:false, reason:'unknown'};
      const candidate = {...item, x, y};
      const next = [...positions.values()].map(value => value.id === id ? candidate : value);
      const reason = validate(next);
      if (reason) return {ok:false, reason};
      positions.set(id, candidate);
      return {ok:true};
    },
    interaction(id) {
      const item = positions.get(id);
      const action = item && furniture[item.kind].action;
      return action ? {...action, x:item.x + action.x, y:item.y + action.y} : null;
    }
  };
}
