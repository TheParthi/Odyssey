import java.util.*;

class MaxStack {
    private final List<Integer> st = new ArrayList<>();

    void push(int x) { st.add(x); }

    int pop() { return st.remove(st.size() - 1); }

    int top() { return st.get(st.size() - 1); }

    int peekMax() {
        int best = st.get(0);
        for (int v : st) best = Math.max(best, v);
        return best;
    }

    int popMax() {
        int at = st.size() - 1;
        for (int i = st.size() - 2; i >= 0; i--) {
            if (st.get(i) > st.get(at)) at = i;
        }
        return st.remove(at);
    }
}

class Solution {
    public Integer[] solve(Op[] ops) {
        MaxStack ms = new MaxStack();
        Integer[] out = new Integer[ops.length];
        for (int k = 0; k < ops.length; k++) {
            switch (ops[k].op) {
                case "push": ms.push(ops[k].a1); out[k] = null; break;
                case "pop": out[k] = ms.pop(); break;
                case "top": out[k] = ms.top(); break;
                case "peekMax": out[k] = ms.peekMax(); break;
                default: out[k] = ms.popMax();
            }
        }
        return out;
    }
}
