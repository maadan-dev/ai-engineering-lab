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


def main() -> None:
    raise NotImplementedError(
        "Build and train your tiny MLP here using Value from autograd.py"
    )


if __name__ == "__main__":
    main()
