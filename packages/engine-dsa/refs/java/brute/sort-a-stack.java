import java.util.*;

class Solution {
    public int[] solve(int[] stack) {
        Deque<Integer> st = new ArrayDeque<>();
        for (int v : stack) st.push(v);
        sortStack(st);
        int[] out = new int[stack.length];
        for (int i = out.length - 1; i >= 0; i--) out[i] = st.pop();
        return out;
    }

    private void sortStack(Deque<Integer> st) {
        if (st.isEmpty()) return;
        int x = st.pop();
        sortStack(st);
        insertSorted(st, x);
    }

    private void insertSorted(Deque<Integer> st, int x) {
        if (st.isEmpty() || st.peek() <= x) {
            st.push(x);
            return;
        }
        int top = st.pop();
        insertSorted(st, x);
        st.push(top);
    }
}
