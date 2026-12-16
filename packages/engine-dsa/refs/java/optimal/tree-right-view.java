import java.util.*;

class Solution {
    private final List<Integer> out = new ArrayList<>();

    private void walk(TreeNode node, int depth) {
        if (node == null) return;
        if (depth == out.size()) out.add(node.val);
        walk(node.right, depth + 1);
        walk(node.left, depth + 1);
    }

    public int[] solve(TreeNode tree) {
        walk(tree, 0);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
