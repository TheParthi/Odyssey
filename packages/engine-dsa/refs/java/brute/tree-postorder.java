import java.util.*;

class Solution {
    private void visit(TreeNode node, List<Integer> out) {
        if (node == null) return;
        visit(node.left, out);
        visit(node.right, out);
        out.add(node.val);
    }

    public int[] solve(TreeNode tree) {
        List<Integer> out = new ArrayList<>();
        visit(tree, out);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
