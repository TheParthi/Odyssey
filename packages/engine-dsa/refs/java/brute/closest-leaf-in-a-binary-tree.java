import java.util.*;

class Solution {
    private final List<List<Integer>> leafPaths = new ArrayList<>();
    private List<Integer> pathK = new ArrayList<>();
    private int k;

    private void walk(TreeNode node, List<Integer> path) {
        if (node == null) return;
        List<Integer> here = new ArrayList<>(path);
        here.add(node.val);
        if (node.val == k) pathK = here;
        if (node.left == null && node.right == null) leafPaths.add(here);
        walk(node.left, here);
        walk(node.right, here);
    }

    public int solve(TreeNode root, int k) {
        this.k = k;
        leafPaths.clear();
        walk(root, new ArrayList<>());
        int best = -1;
        long bestDist = Long.MAX_VALUE;
        for (List<Integer> leaf : leafPaths) {
            int common = 0;
            while (common < leaf.size() && common < pathK.size() && leaf.get(common).equals(pathK.get(common))) common++;
            long dist = leaf.size() + pathK.size() - 2L * common;
            int val = leaf.get(leaf.size() - 1);
            if (dist < bestDist || (dist == bestDist && val < best)) {
                best = val;
                bestDist = dist;
            }
        }
        return best;
    }
}
