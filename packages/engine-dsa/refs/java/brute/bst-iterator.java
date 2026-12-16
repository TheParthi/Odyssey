import java.util.*;

class Solution {
    private List<Integer> vals = new ArrayList<>();
    private int i = 0;

    private void walk(TreeNode node) {
        if (node == null) return;
        walk(node.left);
        vals.add(node.val);
        walk(node.right);
    }

    public Solution(TreeNode tree) {
        walk(tree);
    }

    public int next() {
        return vals.get(i++);
    }

    public boolean hasNext() {
        return i < vals.size();
    }
}
