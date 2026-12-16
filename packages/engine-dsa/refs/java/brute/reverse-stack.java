import java.util.*;

class Solution {
    public int[] solve(int[] stack) {
        Deque<Integer> st = new ArrayDeque<>();
        for (int x : stack) st.push(x);
        List<Integer> held = new ArrayList<>();
        while (!st.isEmpty()) held.add(st.pop());
        int[] out = new int[held.size()];
        for (int i = 0; i < out.length; i++) out[i] = held.get(i);
        return out;
    }
}
