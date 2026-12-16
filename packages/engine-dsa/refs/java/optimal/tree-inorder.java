import java.util.*;

class Solution {
    public int[] solve(TreeNode tree) {
        List<Integer> out = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode node = tree;
        while (node != null || !stack.isEmpty()) {
            if (node != null) {
                stack.push(node);
                node = node.left;
            } else {
                node = stack.pop();
                out.add(node.val);
                node = node.right;
            }
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
