import java.util.*;

class Solution {
    private final Deque<Integer> st = new ArrayDeque<>();

    public int[] solve(int[] stack) {
        for (int x : stack) st.push(x);
        reverse();
        int[] out = new int[st.size()];
        int k = 0;
        for (Iterator<Integer> it = st.descendingIterator(); it.hasNext(); ) out[k++] = it.next();
        return out;
    }

    private void insertAtBottom(int x) {
        if (st.isEmpty()) { st.push(x); return; }
        int top = st.pop();
        insertAtBottom(x);
        st.push(top);
    }

    private void reverse() {
        if (st.isEmpty()) return;
        int top = st.pop();
        reverse();
        insertAtBottom(top);
    }
}
