import java.util.*;

class Solution {
    private final List<Integer> found = new ArrayList<>();
    private int level;
    private void walk(TreeNode node, int depth) {
        if (node == null) return;
        if (depth == level) found.add(node.val);
        walk(node.left, depth + 1);
        walk(node.right, depth + 1);
    }
    public int solve(TreeNode root, int level) {
        this.level = level;
        walk(root, 0);
        if (found.isEmpty()) return -1;
        Collections.sort(found);
        return found.get(found.size() / 2);
    }
}
