import java.util.*;

class Solution {
    public int[] solve(TreeNode tree) {
        int min = tree.val, max = tree.val;
        ArrayDeque<TreeNode> stack = new ArrayDeque<>();
        stack.push(tree);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            if (node.val < min) min = node.val;
            if (node.val > max) max = node.val;
            if (node.left != null) stack.push(node.left);
            if (node.right != null) stack.push(node.right);
        }
        return new int[] { min, max };
    }
}
