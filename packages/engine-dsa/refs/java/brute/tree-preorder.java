import java.util.*;

class Solution {
    private void visit(TreeNode node, List<Integer> out) {
        if (node == null) return;
        out.add(node.val);
        visit(node.left, out);
        visit(node.right, out);
    }

    public int[] solve(TreeNode tree) {
        List<Integer> out = new ArrayList<>();
        visit(tree, out);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
