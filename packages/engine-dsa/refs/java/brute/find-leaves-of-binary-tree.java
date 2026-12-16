import java.util.*;

class Solution {
    public int[][] solve(TreeNode root) {
        List<int[]> out = new ArrayList<>();
        Set<TreeNode> gone = Collections.newSetFromMap(new IdentityHashMap<>());
        while (!gone.contains(root)) {
            List<Integer> round = new ArrayList<>();
            Deque<TreeNode> stack = new ArrayDeque<>();
            stack.push(root);
            while (!stack.isEmpty()) {
                TreeNode node = stack.pop();
                boolean left = node.left != null && !gone.contains(node.left);
                boolean right = node.right != null && !gone.contains(node.right);
                if (!left && !right) {
                    gone.add(node);
                    round.add(node.val);
                }
                if (right) stack.push(node.right);
                if (left) stack.push(node.left);
            }
            out.add(round.stream().mapToInt(Integer::intValue).toArray());
        }
        return out.toArray(new int[0][]);
    }
}
