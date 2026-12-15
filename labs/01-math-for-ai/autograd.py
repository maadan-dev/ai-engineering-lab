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
        self.data = float(data)
        self.grad = 0.0
        self._prev = set(_children)
        self._backward = lambda: None
        self._op = _op

    def __repr__(self) -> str:
        return f"Value(data={self.data}, grad={self.grad})"

    def __add__(self, other: "Value | int | float") -> "Value":
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data + other.data, (self, other), "+")

        def _backward():
            self.grad += out.grad
            other.grad += out.grad

        out._backward = _backward
        return out

    def __radd__(self, other: "int | float") -> "Value":
        return self.__add__(other)

    def __mul__(self, other: "Value | int | float") -> "Value":
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data * other.data, (self, other), "*")

        def _backward():
            self.grad += other.data * out.grad
            other.grad += self.data * out.grad

        out._backward = _backward
        return out

    def __rmul__(self, other: "int | float") -> "Value":
        return self.__mul__(other)

    def __pow__(self, other: int | float) -> "Value":
        assert isinstance(other, (int, float)), "only supports int/float powers"
        out = Value(self.data ** other, (self,), f"**{other}")

        def _backward():
            self.grad += (other * self.data ** (other - 1)) * out.grad

        out._backward = _backward
        return out


    def __neg__(self) -> "Value":
        return self.__mul__(-1)

    def __sub__(self, other: "Value | int | float") -> "Value":
        return self + (-other)

    def __rsub__(self, other: "int | float") -> "Value":
        return other + (-self)

    def __truediv__(self, other: "Value | int | float") -> "Value":
        return self * (other ** -1)

    def __rtruediv__(self, other: "int | float") -> "Value":
        return other * (self ** -1)

    def tanh(self) -> "Value":
        t = math.tanh(self.data)
        out = Value(t, (self,), "tanh")

        def _backward() -> None:
            self.grad += (1.0 - t ** 2) * out.grad

        out._backward = _backward
        return out

    def backward(self) -> None:
        topo: list[Value] = []
        visited: set[Value] = set()

        def build_topo(v: "Value") -> None:
            if v not in visited:
                visited.add(v)
                for child in v._prev:
                    build_topo(child)
                topo.append(v)

        build_topo(self)

        self.grad = 1.0
        for node in reversed(topo):
            node._backward()
