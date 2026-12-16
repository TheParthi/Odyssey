import java.util.*;

class Solution {
    private Set<Long> seen = new HashSet<>();
    private long K;

    private boolean walk(TreeNode node) {
        if (node == null) return false;
        if (seen.contains(K - node.val)) return true;
        seen.add((long) node.val);
        return walk(node.left) || walk(node.right);
    }

    public boolean solve(TreeNode tree, int k) {
        seen.clear();
        K = k;
        return walk(tree);
    }
}
