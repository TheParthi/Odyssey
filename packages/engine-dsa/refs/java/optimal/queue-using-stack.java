import java.util.*;

class Solution {
    private final Deque<Integer> in = new ArrayDeque<>(), out = new ArrayDeque<>();

    public Solution() {
    }

    private void shift() {
        if (out.isEmpty()) while (!in.isEmpty()) out.push(in.pop());
    }

    public void push(int x) {
        in.push(x);
    }

    public int peek() {
        shift();
        return out.isEmpty() ? -1 : out.peek();
    }

    public int pop() {
        shift();
        return out.isEmpty() ? -1 : out.pop();
    }

    public int size() {
        return in.size() + out.size();
    }

    public boolean isEmpty() {
        return in.isEmpty() && out.isEmpty();
    }
}
