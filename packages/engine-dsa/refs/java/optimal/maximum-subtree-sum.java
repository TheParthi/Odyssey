import java.util.*;

class Solution {
    private long best = Long.MIN_VALUE;
    private int bestId = -1, bestVal = 0;
    private long sum(TreeNode node) {
        if (node == null) return 0;
        long here = node.val + sum(node.left) + sum(node.right);
        if (here > best || (here == best && node.id < bestId)) { best = here; bestId = node.id; bestVal = node.val; }
        return here;
    }
    public int[] solve(TreeNode root) {
        sum(root);
        return new int[] { bestVal, (int) best };
    }
}
