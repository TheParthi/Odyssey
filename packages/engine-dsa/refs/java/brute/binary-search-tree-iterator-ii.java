import java.util.*;

class Solution {
    private final List<Integer> vals = new ArrayList<>();
    private int at = -1;

    public Solution(TreeNode root) {
        fill(root);
    }

    private void fill(TreeNode node) {
        if (node == null) return;
        fill(node.left);
        vals.add(node.val);
        fill(node.right);
    }

    public int next() {
        at++;
        return vals.get(at);
    }

    public int prev() {
        at--;
        return vals.get(at);
    }

    public boolean hasPrev() {
        return at > 0;
    }

    public boolean hasNext() {
        return at < vals.size() - 1;
    }
}
