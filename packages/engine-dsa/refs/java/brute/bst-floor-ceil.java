import java.util.*;

class Solution {
    private void walk(TreeNode node, List<Integer> vals) {
        if (node == null) return;
        walk(node.left, vals);
        vals.add(node.val);
        walk(node.right, vals);
    }

    public int[] solve(TreeNode tree, int key) {
        List<Integer> vals = new ArrayList<>();
        walk(tree, vals);
        int floor = -1, ceil = -1;
        for (int v : vals) {
            if (v <= key) floor = v;
            if (v >= key && ceil == -1) ceil = v;
        }
        return new int[] { floor, ceil };
    }
}
