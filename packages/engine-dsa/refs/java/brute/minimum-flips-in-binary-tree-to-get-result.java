import java.util.*;

class Solution {
    private final List<TreeNode> leaves = new ArrayList<>();
    private final Map<TreeNode, Integer> slot = new IdentityHashMap<>();
    private int mask = 0;
    private void collect(TreeNode node) {
        if (node == null) return;
        if (node.val <= 1) { slot.put(node, leaves.size()); leaves.add(node); }
        collect(node.left);
        collect(node.right);
    }
    private boolean evaluate(TreeNode node) {
        if (node.val <= 1) return (node.val ^ ((mask >> slot.get(node)) & 1)) == 1;
        if (node.val == 5) return !evaluate(node.left == null ? node.right : node.left);
        boolean a = evaluate(node.left);
        boolean b = evaluate(node.right);
        if (node.val == 2) return a || b;
        if (node.val == 3) return a && b;
        return a != b;
    }
    public int solve(TreeNode root, boolean result) {
        collect(root);
        int best = Integer.MAX_VALUE;
        for (mask = 0; mask < (1 << leaves.size()); mask++) {
            int flips = Integer.bitCount(mask);
            if (evaluate(root) == result && flips < best) best = flips;
        }
        return best;
    }
}
