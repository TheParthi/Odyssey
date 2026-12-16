import java.util.*;

class Solution {
    private int kth(TreeNode root, int k, boolean leftFirst) {
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode node = root;
        int count = 0;
        while (node != null || !stack.isEmpty()) {
            if (node != null) {
                stack.push(node);
                node = leftFirst ? node.left : node.right;
            } else {
                node = stack.pop();
                count++;
                if (count == k) return node.val;
                node = leftFirst ? node.right : node.left;
            }
        }
        return -1;
    }

    public int[] solve(TreeNode tree, int k) {
        return new int[]{kth(tree, k, true), kth(tree, k, false)};
    }
}
