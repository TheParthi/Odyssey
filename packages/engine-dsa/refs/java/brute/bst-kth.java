import java.util.*;

class Solution {
    private void walk(TreeNode node, List<Integer> vals) {
        if (node == null) return;
        walk(node.left, vals);
        vals.add(node.val);
        walk(node.right, vals);
    }

    public int[] solve(TreeNode tree, int k) {
        List<Integer> vals = new ArrayList<>();
        walk(tree, vals);
        return new int[] { vals.get(k - 1), vals.get(vals.size() - k) };
    }
}
