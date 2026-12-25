// Where everything in the picture goes. Pure arithmetic, no page needed.
// Every customer is a strand as thick as the balance, and all strands together make the trunk.

export const WIDE = {
  width: 800, height: 520, step: 100, pixelsPerCoin: 0.24, largestCoin: 47,
  heights: [92, 212, 318, 412, 458], slab: 26, nameSize: 17, sumSize: 17, totalSize: 34,
};
export const NARROW = {
  width: 400, height: 420, step: 50, pixelsPerCoin: 0.128, largestCoin: 25,
  heights: [64, 156, 238, 312, 342], slab: 16, nameSize: 12, sumSize: 12.5, totalSize: 22,
};

export function centreOf(size, row, index) {
  return (index + 0.5) * 2 ** row * size.step;
}

export function thickness(size, sum) {
  return size.pixelsPerCoin * Math.max(0, Number(sum));
}

export function coinRadius(size, balance) {
  const largestBalance = 380;
  const radius = size.largestCoin * Math.sqrt(Math.abs(Number(balance)) / largestBalance);
  return Math.max(size.largestCoin * 0.34, radius);
}

// For every leaf the left and right edge at each height, from the coin down to the ground.
// Where a joint admits less than what flows in, its strands are squeezed.
export function strandEdges(size, rows) {
  const edges = rows[0].map(() => []);
  let bundles = rows[0].map((leaf, index) =>
    (leaf.sum > 0n ? [{ leaf: index, width: thickness(size, leaf.sum) }] : []));

  rows.forEach((row, height) => {
    if (height > 0) {
      bundles = row.map((joint, index) => {
        const strands = [...bundles[2 * index], ...bundles[2 * index + 1]];
        const squeeze = thickness(size, joint.sum) / totalWidth(strands);
        return strands.map(({ leaf, width }) => ({ leaf, width: width * squeeze }));
      });
    }
    bundles.forEach((strands, index) => {
      let left = centreOf(size, height, index) - totalWidth(strands) / 2;
      for (const { leaf, width } of strands) {
        edges[leaf].push({ left, right: left + width });
        left += width;
      }
    });
  });

  // the trunk goes straight down to the ground
  return edges.map((strand) => (strand.length > 0 ? [...strand, strand.at(-1)] : strand));
}

// One outline: down the left edge, back up the right one.
export function strandPath(size, edges) {
  const { heights } = size;
  const curve = (from, to, side) => {
    const middle = (heights[from] + heights[to]) / 2;
    return `C${edges[from][side]} ${middle} ${edges[to][side]} ${middle} ${edges[to][side]} ${heights[to]}`;
  };
  const last = edges.length - 1;
  let path = `M${edges[0].left} ${heights[0]}`;
  for (let i = 0; i < last; i++) path += curve(i, i + 1, 'left');
  path += `L${edges[last].right} ${heights[last]}`;
  for (let i = last; i > 0; i--) path += curve(i, i - 1, 'right');
  return `${path}Z`;
}

const totalWidth = (strands) => strands.reduce((sum, strand) => sum + strand.width, 0);
