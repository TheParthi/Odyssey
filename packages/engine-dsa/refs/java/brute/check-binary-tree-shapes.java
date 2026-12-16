import java.util.*;

class Solution {
    public String solve(int root, int[] left, int[] right) {
        int n = left.length;
        boolean full = true;
        for (int u = 0; u < n; u++) {
            if ((left[u] == -1) != (right[u] == -1)) full = false;
        }
        int[] depth = new int[n];
        List<Integer> order = new ArrayList<>();
        if (n > 0) order.add(root);
        for (int h = 0; h < order.size(); h++) {
            int u = order.get(h);
            if (left[u] != -1) { depth[left[u]] = depth[u] + 1; order.add(left[u]); }
            if (right[u] != -1) { depth[right[u]] = depth[u] + 1; order.add(right[u]); }
        }
        boolean sameDepth = true;
        for (int u = 0; u < n; u++) {
            if (left[u] == -1 && right[u] == -1 && depth[u] != depth[order.get(n - 1)]) sameDepth = false;
        }
        boolean gap = false, complete = true;
        for (int h = 0; h < n; h++) {
            int u = order.get(h);
            for (int c : new int[]{left[u], right[u]}) {
                if (c == -1) gap = true;
                else if (gap) complete = false;
            }
        }
        boolean perfect = full && sameDepth;
        return (full ? "YES" : "NO") + " " + (complete ? "YES" : "NO") + " " + (perfect ? "YES" : "NO");
    }
}
