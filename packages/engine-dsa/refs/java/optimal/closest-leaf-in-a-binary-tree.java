import java.util.*;

class Solution {
    private Map<Integer, TreeNode> byVal = new HashMap<>();
    private Map<Integer, Integer> up = new HashMap<>();

    private void link(TreeNode node, Integer parentVal) {
        if (node == null) return;
        byVal.put(node.val, node);
        up.put(node.val, parentVal);
        link(node.left, node.val);
        link(node.right, node.val);
    }

    public int solve(TreeNode root, int k) {
        byVal.clear(); up.clear();
        link(root, null);
        Set<Integer> seen = new HashSet<>();
        seen.add(k);
        List<Integer> level = new ArrayList<>();
        level.add(k);
        while (!level.isEmpty()) {
            int best = Integer.MAX_VALUE;
            boolean any = false;
            for (int x : level) {
                TreeNode n = byVal.get(x);
                if (n.left == null && n.right == null) { any = true; best = Math.min(best, x); }
            }
            if (any) return best;
            List<Integer> next = new ArrayList<>();
            for (int v : level) {
                TreeNode n = byVal.get(v);
                Integer[] ws = { n.left == null ? null : n.left.val, n.right == null ? null : n.right.val, up.get(v) };
                for (Integer w : ws) {
                    if (w != null && !seen.contains(w)) { seen.add(w); next.add(w); }
                }
            }
            level = next;
        }
        return -1;
    }
}
