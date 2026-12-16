import java.util.*;

class Solution {
    public int solve(TreeNode tree) {
        long best = 0;
        ArrayDeque<TreeNode> nodes = new ArrayDeque<>();
        ArrayDeque<Long> idxs = new ArrayDeque<>();
        nodes.add(tree);
        idxs.add(0L);
        while (!nodes.isEmpty()) {
            int size = nodes.size();
            long first = idxs.peekFirst();
            long last = idxs.peekLast();
            best = Math.max(best, last - first + 1);
            for (int i = 0; i < size; i++) {
                TreeNode node = nodes.poll();
                long pos = idxs.poll() - first;
                if (node.left != null) { nodes.add(node.left); idxs.add(2 * pos + 1); }
                if (node.right != null) { nodes.add(node.right); idxs.add(2 * pos + 2); }
            }
        }
        return (int) best;
    }
}
