import java.util.*;

class Solution {
    private int chainFrom(TreeNode node) {
        int best = 1;
        if (node.left != null && node.left.val == node.val + 1) best = Math.max(best, 1 + chainFrom(node.left));
        if (node.right != null && node.right.val == node.val + 1) best = Math.max(best, 1 + chainFrom(node.right));
        return best;
    }

    public int solve(TreeNode root) {
        int answer = 0;
        Deque<TreeNode> stack = new ArrayDeque<>();
        stack.push(root);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            answer = Math.max(answer, chainFrom(node));
            if (node.left != null) stack.push(node.left);
            if (node.right != null) stack.push(node.right);
        }
        return answer;
    }
}
