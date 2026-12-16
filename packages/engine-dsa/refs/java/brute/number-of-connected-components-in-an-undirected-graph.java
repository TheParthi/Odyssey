import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        int[] label = new int[n];
        for (int i = 0; i < n; i++) label[i] = i;
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int[] e : edges) {
                int u = e[0], v = e[1];
                if (label[u] != label[v]) {
                    label[u] = Math.min(label[u], label[v]);
                    label[v] = label[u];
                    changed = true;
                }
            }
        }
        Set<Integer> distinct = new HashSet<>();
        for (int l : label) distinct.add(l);
        return distinct.size();
    }
}
