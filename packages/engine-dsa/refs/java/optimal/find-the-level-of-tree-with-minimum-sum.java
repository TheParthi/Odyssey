import java.util.*;

class Solution {
    public int solve(TreeNode root) {
        ArrayDeque<TreeNode> queue = new ArrayDeque<>();
        queue.add(root);
        int level = 0, best = 0;
        long bestSum = Long.MAX_VALUE;
        while (!queue.isEmpty()) {
            level++;
            int size = queue.size();
            long sum = 0;
            for (int k = 0; k < size; k++) {
                TreeNode node = queue.poll();
                sum += node.val;
                if (node.left != null) queue.add(node.left);
                if (node.right != null) queue.add(node.right);
            }
            if (sum < bestSum) { bestSum = sum; best = level; }
        }
        return best;
    }
}
