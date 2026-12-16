class Solution {
    private int best = 0;

    // returns {ok, min, max, size}
    private long[] info(TreeNode node) {
        if (node == null) return new long[]{1, Long.MAX_VALUE, Long.MIN_VALUE, 0};
        long[] l = info(node.left);
        long[] r = info(node.right);
        if (l[0] == 1 && r[0] == 1 && l[2] < node.val && node.val < r[1]) {
            long size = l[3] + r[3] + 1;
            best = (int) Math.max(best, size);
            return new long[]{1, Math.min(l[1], node.val), Math.max(r[2], node.val), size};
        }
        return new long[]{0, 0, 0, 0};
    }

    public int solve(TreeNode tree) {
        info(tree);
        return best;
    }
}
