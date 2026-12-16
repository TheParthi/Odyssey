import java.util.*;

class Solution {
    private final List<Long> sums = new ArrayList<>();
    private long sum(TreeNode node) {
        if (node == null) return 0;
        long s = node.val + sum(node.left) + sum(node.right);
        sums.add(s);
        return s;
    }
    public boolean solve(TreeNode root) {
        long whole = sum(root);
        sums.remove(sums.size() - 1);
        if (whole % 2 != 0) return false;
        return sums.contains(whole / 2);
    }
}
