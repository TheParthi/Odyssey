import java.util.*;

class Solution {
    public int solve(TreeNode root) {
        long best = Long.MIN_VALUE;
        Deque<TreeNode> nodeStack = new ArrayDeque<>();
        Deque<List<Integer>> pathStack = new ArrayDeque<>();
        nodeStack.push(root);
        pathStack.push(new ArrayList<>(List.of(root.val)));
        while (!nodeStack.isEmpty()) {
            TreeNode node = nodeStack.pop();
            List<Integer> path = pathStack.pop();
            long score = 0;
            for (int k = 0; k < path.size(); k++) score += (long) (k + 1) * path.get(path.size() - 1 - k);
            if (score > best) best = score;
            if (node.left != null) {
                nodeStack.push(node.left);
                List<Integer> next = new ArrayList<>(path);
                next.add(node.left.val);
                pathStack.push(next);
            }
            if (node.right != null) {
                nodeStack.push(node.right);
                List<Integer> next = new ArrayList<>(path);
                next.add(node.right.val);
                pathStack.push(next);
            }
        }
        return (int) best;
    }
}
