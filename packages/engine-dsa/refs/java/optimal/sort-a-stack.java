import java.util.*;

class Solution {
    public int[] solve(int[] stack) {
        Deque<Integer> st = new ArrayDeque<>();
        for (int x : stack) st.push(x);
        Deque<Integer> tmp = new ArrayDeque<>();
        while (!st.isEmpty()) {
            int x = st.pop();
            while (!tmp.isEmpty() && tmp.peek() < x) st.push(tmp.pop());
            tmp.push(x);
        }
        int[] out = new int[stack.length];
        int k = 0;
        while (!tmp.isEmpty()) out[k++] = tmp.pop();
        return out;
    }
}
