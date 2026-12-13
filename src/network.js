// One shared 5x5 receptive field. The hidden units learn local edge patterns.
export function predict(patch, weights, hidden) {
  let offset = 0;
  for (let j = 0; j < hidden.length; j++) {
    let v = weights[offset++];
    for (let i = 0; i < 25; i++) v += patch[i] * weights[offset++];
    hidden[j] = Math.tanh(v);
  }
  let out = weights[offset++];
  for (const h of hidden) out += h * weights[offset++];
  return 1 / (1 + Math.exp(-out));
}
