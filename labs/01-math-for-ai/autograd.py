"""Part D: Scalar Autograd Engine (Pure Python — No NumPy, No PyTorch)."""

import math


class Value:
    """A scalar node in a dynamic computation graph supporting reverse-mode autodiff.

    Required attributes:
        data (float): The scalar numeric value.
        grad (float): Gradient d(loss)/d(self), initialized to 0.0.
        _prev (set[Value]): Parent Value nodes that produced this node.
        _backward (callable): Local chain-rule closure updating parent .grad values.

    Required operations (must also support Python int/float on left or right):
        +, -, *, /, ** (with numeric exponent), unary -, and .tanh()

    Important:
        - Always ACCUMULATE gradients (`+=`, never `=`) inside every `_backward`
          so a variable reused in multiple branches (e.g. `x * x + x`) gets the
          sum of gradients from every path.
        - `.backward()` must build a topological ordering of the DAG, set
          `self.grad = 1.0`, and invoke `_backward()` in reverse topological order.
    """

    def __init__(self, data: float, _children: tuple = (), _op: str = "") -> None:
        raise NotImplementedError("Implement Value.__init__ in autograd.py")

    def __repr__(self) -> str:
        return f"Value(data={self.data}, grad={self.grad})"

    def __add__(self, other: "Value | int | float") -> "Value":
        raise NotImplementedError("Implement Value.__add__ in autograd.py")

    def __radd__(self, other: "int | float") -> "Value":
        raise NotImplementedError("Implement Value.__radd__ in autograd.py")

    def __mul__(self, other: "Value | int | float") -> "Value":
        raise NotImplementedError("Implement Value.__mul__ in autograd.py")

    def __rmul__(self, other: "int | float") -> "Value":
        raise NotImplementedError("Implement Value.__rmul__ in autograd.py")

    def __pow__(self, other: int | float) -> "Value":
        raise NotImplementedError("Implement Value.__pow__ in autograd.py")

    def __neg__(self) -> "Value":
        raise NotImplementedError("Implement Value.__neg__ in autograd.py")

    def __sub__(self, other: "Value | int | float") -> "Value":
        raise NotImplementedError("Implement Value.__sub__ in autograd.py")

    def __rsub__(self, other: "int | float") -> "Value":
        raise NotImplementedError("Implement Value.__rsub__ in autograd.py")

    def __truediv__(self, other: "Value | int | float") -> "Value":
        raise NotImplementedError("Implement Value.__truediv__ in autograd.py")

    def __rtruediv__(self, other: "int | float") -> "Value":
        raise NotImplementedError("Implement Value.__rtruediv__ in autograd.py")

    def tanh(self) -> "Value":
        raise NotImplementedError("Implement Value.tanh in autograd.py")

    def backward(self) -> None:
        raise NotImplementedError("Implement Value.backward in autograd.py")
