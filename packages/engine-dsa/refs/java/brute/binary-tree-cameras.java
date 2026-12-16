import java.util.*;

class Solution {
    public int solve(TreeNode root) {
        List<TreeNode> nodes = new ArrayList<>();
        List<Integer> parentList = new ArrayList<>();
        if (root != null) { nodes.add(root); parentList.add(-1); }
        for (int i = 0; i < nodes.size(); i++) {
            TreeNode t = nodes.get(i);
            if (t.left != null) { nodes.add(t.left); parentList.add(i); }
            if (t.right != null) { nodes.add(t.right); parentList.add(i); }
        }
        int n = nodes.size();
        int[] parent = new int[n];
        for (int i = 0; i < n; i++) parent[i] = parentList.get(i);
        int best = n;
        for (int mask = 0; mask < (1 << n); mask++) {
            int cams = Integer.bitCount(mask);
            if (cams >= best) continue;
            boolean ok = true;
            for (int v = 0; v < n && ok; v++) {
                int p = parent[v];
                boolean watched = ((mask >> v) & 1) == 1 || (p >= 0 && ((mask >> p) & 1) == 1);
                for (int c = 0; c < n && !watched; c++) if (parent[c] == v && ((mask >> c) & 1) == 1) watched = true;
                if (!watched) ok = false;
            }
            if (ok) best = cams;
        }
        return best;
    }
}
