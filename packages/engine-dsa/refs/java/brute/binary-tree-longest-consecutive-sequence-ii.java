import java.util.*;

class Solution {
    private int chain(TreeNode node, int step) {
        int best = 1;
        if (node.left != null && node.left.val == node.val + step) best = Math.max(best, 1 + chain(node.left, step));
        if (node.right != null && node.right.val == node.val + step) best = Math.max(best, 1 + chain(node.right, step));
        return best;
    }

    public int solve(TreeNode root) {
        int answer = 0;
        Deque<TreeNode> stack = new ArrayDeque<>();
        stack.push(root);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            int up = chain(node, 1);
            int down = chain(node, -1);
            answer = Math.max(answer, up + down - 1);
            if (node.left != null) stack.push(node.left);
            if (node.right != null) stack.push(node.right);
        }
        return answer;
    }
}
