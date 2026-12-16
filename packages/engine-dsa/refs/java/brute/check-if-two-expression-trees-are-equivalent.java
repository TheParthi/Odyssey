import java.util.*;

class Solution {
    private void collect(TreeNode node, List<String> out) {
        if (node.val.equals("+")) {
            collect(node.left, out);
            collect(node.right, out);
        } else {
            out.add(node.val);
        }
    }

    public boolean solve(TreeNode root1, TreeNode root2) {
        List<String> a = new ArrayList<>(), b = new ArrayList<>();
        collect(root1, a);
        collect(root2, b);
        Collections.sort(a);
        Collections.sort(b);
        return String.join("", a).equals(String.join("", b));
    }
}
