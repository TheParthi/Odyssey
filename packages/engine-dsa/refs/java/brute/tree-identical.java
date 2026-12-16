import java.util.*;

class Solution {
    private void write(TreeNode node, List<String> parts) {
        if (node == null) { parts.add("#"); return; }
        parts.add(String.valueOf(node.val));
        write(node.left, parts);
        write(node.right, parts);
    }

    public boolean solve(TreeNode p, TreeNode q) {
        List<String> a = new ArrayList<>(), b = new ArrayList<>();
        write(p, a);
        write(q, b);
        return String.join(",", a).equals(String.join(",", b));
    }
}
