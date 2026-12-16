import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        boolean[] seen = new boolean[n];
        int count = 0;
        for (int s = 0; s < n; s++) {
            if (seen[s]) continue;
            count++;
            seen[s] = true;
            Deque<Integer> st = new ArrayDeque<>();
            st.push(s);
            while (!st.isEmpty()) {
                int x = st.pop();
                for (int y : adj.get(x)) if (!seen[y]) { seen[y] = true; st.push(y); }
            }
        }
        return count;
    }
}
