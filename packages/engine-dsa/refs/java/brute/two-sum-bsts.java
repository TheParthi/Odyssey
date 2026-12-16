import java.util.*;

class Solution {
    private void collect(TreeNode node, List<Integer> out) {
        if (node == null) return;
        out.add(node.val);
        collect(node.left, out);
        collect(node.right, out);
    }
    public boolean solve(TreeNode root1, TreeNode root2, int target) {
        List<Integer> a = new ArrayList<>(), b = new ArrayList<>();
        collect(root1, a);
        collect(root2, b);
        for (int i = 0; i < a.size(); i++) {
            for (int j = 0; j < b.size(); j++) {
                if ((long) a.get(i) + b.get(j) == target) return true;
            }
        }
        return false;
    }
}
