import java.util.*;

class Solution {
    private void collect(TreeNode node, List<Integer> out) {
        if (node == null) return;
        out.add(node.val);
        collect(node.left, out);
        collect(node.right, out);
    }
    public int solve(TreeNode root, int k) {
        int count = 0;
        Deque<TreeNode> stack = new ArrayDeque<>();
        if (root != null) stack.push(root);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            List<Integer> values = new ArrayList<>();
            collect(node, values);
            int smaller = 0;
            for (int x : values) if (x < node.val) smaller++;
            if (smaller >= k) count++;
            if (node.left != null) stack.push(node.left);
            if (node.right != null) stack.push(node.right);
        }
        return count;
    }
}
