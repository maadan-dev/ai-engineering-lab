"""Part D (Application): Train a tiny 2-layer MLP using your `Value` autograd engine.

Goal:
    1. Build a small MLP (e.g., 2 inputs -> 4 hidden tanh neurons -> 1 output)
       using ONLY your `Value` class from `autograd.py`.
    2. Train it with vanilla gradient descent on a 4-point toy dataset
       (e.g., XOR or simple binary pattern):
           xs = [[0.0, 0.0], [0.0, 1.0], [1.0, 0.0], [1.0, 1.0]]
           ys = [-1.0, 1.0, 1.0, -1.0]
    3. Print the loss every few epochs and confirm it decreases smoothly toward 0.
    4. Remember to reset every parameter's `.grad = 0.0` before calling `.backward()`!
"""

import random
from autograd import Value

class Neuron:
    def __init__(self, n_inputs):
        self.weights = [Value(random.uniform(-1, 1)) for _ in range(n_inputs)]
        self.bias = Value(random.uniform(-1, 1))

    def __call__(self, x):
        return (self.bias + sum(w * u for w, u in zip(self.weights, x))).tanh()

    def parameters(self):
        return self.weights + [self.bias]

class Layer:
    def __init__(self, n_in, n_out):
        self.neurons = [Neuron(n_in) for _ in range(n_out)]

    def __call__(self, x):
        return [neuron(x) for neuron in self.neurons]

    def parameters(self):
        result = []
        for n in self.neurons:
            result.extend(n.parameters())
        return result
        
class MLP:
    def __init__(self, n_in, layer_sizes):
        sizes = [n_in] + layer_sizes
        self.layers = []
        for i in range(len(layer_sizes)):
            self.layers.append(Layer(sizes[i], sizes[i + 1]))

    def __call__(self, x):
        for layer in self.layers:
            x = layer(x)
        return x[0] if len(x) == 1 else x

    def parameters(self):
        result = []
        for layer in self.layers:
            result.extend(layer.parameters())
        return result


def main() -> None:
    random.seed(42)

    xs = [
        [0.0, 0.0],
        [0.0, 1.0],
        [1.0, 0.0],
        [1.0, 1.0],
    ]
    ys = [-1.0, 1.0, 1.0, -1.0]

    model = MLP(2, [4, 1])
    lr = 0.05

    for epoch in range(300):
        # 1. Forward pass: predict all 4 points & compute squared error loss
        ypreds = [model(x) for x in xs]
        loss = sum((ypred - y) ** 2 for ypred, y in zip(ypreds, ys))

        # 2. Zero gradients before backward pass
        for p in model.parameters():
            p.grad = 0.0

        # 3. Backward pass: compute d(loss)/d(p) for every parameter
        loss.backward()

        # 4. Gradient descent step: nudge each parameter downhill
        for p in model.parameters():
            p.data -= lr * p.grad

        if epoch % 15 == 0 or epoch == 299:
            print(f"Epoch {epoch:3d} | Loss: {loss.data:.4f}")

    print("\nFinal predictions:")
    for x, y, ypred in zip(xs, ys, ypreds):
        print(f"Input: {x} | Target: {y:4.1f} | Pred: {ypred.data:6.3f}")

if __name__ == "__main__":
    main()

