import java.util.*;

class Solution {
    public int[] solve(TreeNode root, double target, int k) {
        List<Integer> vals = new ArrayList<>();
        Deque<TreeNode> stack = new ArrayDeque<>();
        if (root != null) stack.push(root);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            vals.add(node.val);
            if (node.left != null) stack.push(node.left);
            if (node.right != null) stack.push(node.right);
        }
        vals.sort((a, b) -> {
            int c = Double.compare(Math.abs(a - target), Math.abs(b - target));
            return c != 0 ? c : Integer.compare(a, b);
        });
        int[] pick = new int[Math.min(k, vals.size())];
        for (int i = 0; i < pick.length; i++) pick[i] = vals.get(i);
        Arrays.sort(pick);
        return pick;
    }
}
