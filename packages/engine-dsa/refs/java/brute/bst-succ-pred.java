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
        int at = vals.indexOf(key);
        int pred = at > 0 ? vals.get(at - 1) : -1;
        int succ = at < vals.size() - 1 ? vals.get(at + 1) : -1;
        return new int[] { pred, succ };
    }
}
