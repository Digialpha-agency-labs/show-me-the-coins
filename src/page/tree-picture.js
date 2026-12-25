// Draws the tree of balances and lets light run through it while a customer checks a receipt.
import { svg, wantsCalm } from './dom.js';
import { WIDE, NARROW, centreOf, thickness, coinRadius, strandEdges, strandPath } from './tree-shape.js';

export function makeTreePicture(box, { texts, format, rightToLeft, onCoin }) {
  // Everything about the drawing that is on the page now. A new drawing replaces it and stops running light.
  let drawing = null;

  // view: { scene, treeNumber, seat: 'customer' | 'exchange', customer }
  function draw(view) {
    const focused = document.activeElement?.dataset?.coin;
    const size = box.clientWidth < 560 ? NARROW : WIDE;
    const { rows, published } = view.scene.trees[view.treeNumber];
    const layers = {
      strands: svg('g', { class: 'strands' }),
      light: svg('g'),
      ground: svg('g', { class: 'ground' }),
      top: svg('g'),
    };
    const strands = strandEdges(size, rows);
    drawing = { ...view, size, rows, published, layers, strands, coins: [] };

    strands.forEach((edges, index) => {
      if (edges.length === 0) return;
      layers.strands.append(svg('path', { d: strandPath(size, edges), class: `shade${index % 2}` }));
    });
    drawGround();
    drawSums();
    rows[0].forEach((_, index) => drawCoin(index));

    const description = format.fill(texts.treeLabel, {
      total: format.number(published.total), held: format.number(view.scene.coinsShown),
    });
    const viewBox = `0 0 ${size.width} ${size.height}`;
    const picture = svg('svg', { viewBox, role: 'group', 'aria-label': description });
    picture.append(layers.strands, layers.light, layers.ground, layers.top);
    box.replaceChildren(picture);
    if (focused !== undefined) drawing.coins[focused].focus();
    return drawing;
  }

  // The coins lie under the trunk in the same scale, so a trunk that is too wide has nothing to stand on.
  function drawGround() {
    const { scene, size, published, layers: { ground }, seat } = drawing;
    const middle = size.width / 2;
    const top = size.heights.at(-1);
    const shown = thickness(size, scene.coinsShown);
    const owed = thickness(size, published.total);
    const slab = (className, x, width) =>
      ground.append(svg('rect', { class: className, x, y: top, width, height: size.slab, rx: 3 }));

    slab('coins', middle - shown / 2, shown);
    for (let x = 8; x < shown - 3; x += 8) {
      ground.append(svg('path', { d: `M${middle - shown / 2 + x} ${top + 3}v${size.slab - 6}` }));
    }
    if (owed > shown) {
      slab('gap', middle - owed / 2, (owed - shown) / 2);
      slab('gap', middle + shown / 2, (owed - shown) / 2);
    }
    if (seat === 'exchange' && scene.hollowCoins > 0n) {
      const hollow = thickness(size, scene.hollowCoins);
      slab('hollow', middle + shown / 2 - hollow, hollow);
    }

    const owesSide = rightToLeft ? 1 : -1;
    const distance = size === WIDE ? Math.max(owed, shown) / 2 + 22 : 100;
    drawTotal(texts.owes, published.total, owesSide, distance);
    drawTotal(texts.holds, scene.coinsShown, -owesSide, distance);
    drawRootCode(owesSide);
  }

  function drawTotal(caption, value, side, distance) {
    const { size, layers: { ground } } = drawing;
    const x = size.width / 2 + side * distance;
    const y = size.heights.at(-1) + (size === WIDE ? -14 : 34);
    const outside = side < 0 ? 'end' : 'start';
    const anchor = size === WIDE ? outside : 'middle';
    const common = { x, 'text-anchor': anchor };
    const numberStyle = { y: y + size.totalSize, class: 'total', 'font-size': size.totalSize };
    ground.append(
      svg('text', { ...common, y, class: 'caption', 'font-size': size.nameSize }, caption),
      svg('text', { ...common, ...numberStyle }, format.number(value)),
    );
  }

  // Two separate texts, so that right-to-left words never tear the code apart.
  function drawRootCode(captionSide) {
    const { size, published, treeNumber, layers: { ground } } = drawing;
    const middle = size.width / 2;
    const common = { y: size.height - 4, 'font-size': size.nameSize };
    const anchor = (side) => (side < 0 ? 'end' : 'start');
    const write = (side, className, text) => ground.append(
      svg('text', { ...common, x: middle + side * 4, 'text-anchor': anchor(side), class: className }, text));
    write(captionSide, 'caption', texts.root);
    write(-captionSide, `code tree${treeNumber}`, published.root.slice(0, 8));
  }

  // The exchange sees the sum at every joint. A customer sees only what the receipt tells.
  function drawSums() {
    const { rows, scene, seat, customer } = drawing;
    const { leaf, receipt } = scene.customers[customer];
    for (const height of [1, 2]) {
      rows[height].forEach((joint, index) => {
        const isOnReceipt = index === neighbourOf(leaf >> height);
        if (seat === 'exchange') drawSum(height, index, joint.sum);
        else if (isOnReceipt) drawSum(height, index, BigInt(receipt.path[height].sum));
      });
    }
  }

  function drawSum(height, index, sum) {
    const { size, layers: { top } } = drawing;
    const text = format.amount(sum);
    const width = (text.length * 0.62 + 1) * size.sumSize;
    const x = centreOf(size, height, index);
    const y = size.heights[height];
    const middle = { x, y: y + size.sumSize * 0.36, 'text-anchor': 'middle' };
    top.append(
      svg('rect', {
        class: 'sum-plate', x: x - width / 2, y: y - size.sumSize * 0.85,
        width, height: size.sumSize * 1.7, rx: size.sumSize * 0.85,
      }),
      svg('text', { ...middle, class: 'sum', 'font-size': size.sumSize }, text),
    );
  }

  function drawCoin(index) {
    const { rows, scene, size, seat, layers: { light, top } } = drawing;
    const leaf = rows[0][index];
    const customer = scene.customers[index];
    const isInvented = !customer && leaf.sum !== 0n;
    const isMissing = leaf.id === '';
    const isMe = seat === 'customer' && index === drawing.customer;
    const isOnReceipt = index === neighbourOf(scene.customers[drawing.customer].leaf);
    const canPress = customer && (seat === 'customer' || scene.trick.picked);

    const balance = customer?.balance ?? leaf.sum;
    const label = customer ? texts.names[customer.key] : isInvented ? texts.nobody : texts.empty;
    const x = centreOf(size, 0, index);
    const y = size.heights[0];
    const radius = coinRadius(size, balance);

    const classes = ['coin'];
    if (isMissing) classes.push('missing');
    if (isInvented) classes.push('invented');
    if (isMe) classes.push('me');
    if (canPress) classes.push('press');
    if (seat === 'customer' && !isMe && !isOnReceipt) classes.push('unknown');
    const coin = svg('g', { class: classes.join(' ') });

    if (isInvented) light.append(svg('path', { class: 'pull', d: pullPath(index) }));
    coin.append(svg('circle', { cx: x, cy: y, r: radius }));
    if (radius > size.largestCoin / 2) {
      coin.append(svg('circle', { class: 'rim', cx: x, cy: y, r: radius * 0.8 }));
    }

    const write = (line, className, text) => {
      const place = { x, y: size.nameSize * line, 'text-anchor': 'middle' };
      coin.append(svg('text', { ...place, class: className, 'font-size': size.nameSize }, text));
    };
    write(1, 'name', label);
    if (customer || isInvented) write(2.15, 'balance', format.amount(balance));

    if (canPress) {
      const isPressed = seat === 'customer' ? isMe : isMissing;
      const state = seat === 'exchange' && isMissing ? ` (${texts.out})` : '';
      makeButton(coin, index, `${label} ${format.amount(balance)}${state}`, isPressed);
    }
    drawing.coins.push(coin);
    top.append(coin);
  }

  function pullPath(index) {
    const { size } = drawing;
    const from = { x: centreOf(size, 0, index), y: size.heights[0] };
    const to = { x: centreOf(size, 1, index >> 1), y: size.heights[1] };
    const middle = (from.y + to.y) / 2;
    return `M${from.x} ${from.y}C${from.x} ${middle} ${to.x} ${middle} ${to.x} ${to.y}`;
  }

  function makeButton(coin, index, label, isPressed) {
    const attributes = {
      role: 'button', tabindex: 0, 'data-coin': index, 'aria-label': label, 'aria-pressed': isPressed,
    };
    for (const [name, value] of Object.entries(attributes)) coin.setAttribute(name, value);
    coin.addEventListener('click', () => onCoin(index));
    coin.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onCoin(index);
    });
  }

  // Light runs from the coin towards the trunk and stops where the numbers stop fitting.
  // Answers false if another drawing took over in the meantime.
  async function showCheck(index, result, milliseconds) {
    const mine = drawing;
    const { size, scene, strands, layers } = mine;
    const { leaf } = scene.customers[index];
    const ground = size.heights.length - 1;
    const end = result.ok ? ground : firstMismatch(leaf, result.trail);
    const isLit = strands[leaf].length > 0 && end > 0;

    if (isLit) {
      const distance = size.heights[end] - size.heights[0];
      const window = svg('rect', { x: 0, y: size.heights[0], width: size.width, height: 0 });
      const clip = svg('clipPath', { id: `light-${index}` });
      clip.append(window);
      const className = result.ok ? 'accepted' : 'refused';
      layers.light.append(clip, svg('path', {
        d: strandPath(size, strands[leaf]), class: className, 'clip-path': `url(#light-${index})`,
      }));
      const isCurrent = () => mine === drawing;
      const openWindow = (share) => window.setAttribute('height', distance * share);
      await animate(openWindow, (milliseconds * end) / ground, isCurrent);
    }

    if (mine !== drawing) return false;
    markCoin(index, result.ok);
    if (!result.ok && end > 0) markBreak(end, leaf >> end);
    return true;
  }

  // The customer cannot see where it breaks. The picture can, because it has the whole tree.
  function firstMismatch(leaf, trail) {
    const { rows } = drawing;
    const height = trail.findIndex((step, row) => step.hash !== rows[row][leaf >> row].hash);
    return height >= 0 ? height : Math.min(trail.length, rows.length - 1);
  }

  function markCoin(index, ok) {
    const { size, coins } = drawing;
    const x = centreOf(size, 0, index);
    const y = size.heights[0];
    const reach = size.largestCoin * 0.18;
    const tick = `M${x - reach} ${y}l${reach * 0.7} ${reach * 0.8}l${reach * 1.3} ${-reach * 1.6}`;
    coins[index].classList.add(ok ? 'accepted' : 'refused');
    coins[index].append(svg('path', { class: 'mark', d: ok ? tick : cross(x, y, reach) }));
  }

  function markBreak(height, index) {
    const { size, layers } = drawing;
    const reach = size.largestCoin * 0.3;
    const y = size.heights[height] - size.sumSize * 1.2 - reach;
    layers.top.append(svg('path', { class: 'break', d: cross(centreOf(size, height, index), y, reach) }));
  }

  return { draw, showCheck };
}

const neighbourOf = (index) => index ^ 1;

const cross = (x, y, reach) =>
  `M${x - reach} ${y - reach}l${2 * reach} ${2 * reach}m0 ${-2 * reach}l${-2 * reach} ${2 * reach}`;

function animate(paint, milliseconds, isCurrent) {
  if (wantsCalm() || milliseconds === 0) {
    paint(1);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const start = performance.now();
    const tick = (now) => {
      const share = Math.min(1, Math.max(0, (now - start) / milliseconds));
      paint(share);
      if (share < 1 && isCurrent()) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}
