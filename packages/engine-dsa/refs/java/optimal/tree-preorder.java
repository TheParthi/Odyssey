import java.util.*;

class Solution {
    public int[] solve(TreeNode tree) {
        List<Integer> out = new ArrayList<>();
        if (tree == null) return new int[0];
        Deque<TreeNode> stack = new ArrayDeque<>();
        stack.push(tree);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            out.add(node.val);
            if (node.right != null) stack.push(node.right);
            if (node.left != null) stack.push(node.left);
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
