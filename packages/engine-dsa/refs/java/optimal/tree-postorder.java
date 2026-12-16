import java.util.*;

class Solution {
    public int[] solve(TreeNode tree) {
        List<Integer> out = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        TreeNode node = tree, last = null;
        while (node != null || !stack.isEmpty()) {
            if (node != null) {
                stack.push(node);
                node = node.left;
            } else {
                TreeNode top = stack.peek();
                if (top.right != null && top.right != last) {
                    node = top.right;
                } else {
                    out.add(top.val);
                    last = stack.pop();
                }
            }
        }
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
