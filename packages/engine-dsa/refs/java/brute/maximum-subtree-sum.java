import java.util.*;

class Solution {
    private long total(TreeNode node) {
        if (node == null) return 0;
        return node.val + total(node.left) + total(node.right);
    }
    public int[] solve(TreeNode root) {
        long best = Long.MIN_VALUE;
        int bestVal = 0;
        List<TreeNode> queue = new ArrayList<>();
        queue.add(root);
        int head = 0;
        while (head < queue.size()) {
            TreeNode node = queue.get(head++);
            long sum = total(node);
            if (sum > best) { best = sum; bestVal = node.val; }
            if (node.left != null) queue.add(node.left);
            if (node.right != null) queue.add(node.right);
        }
        return new int[] { bestVal, (int) best };
    }
}
