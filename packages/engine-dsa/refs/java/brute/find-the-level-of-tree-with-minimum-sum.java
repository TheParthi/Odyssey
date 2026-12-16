class Solution {
    private long sumAt(TreeNode node, int depth) {
        if (node == null) return 0;
        if (depth == 1) return node.val;
        return sumAt(node.left, depth - 1) + sumAt(node.right, depth - 1);
    }

    public int solve(TreeNode root) {
        int best = 0;
        long bestSum = Long.MAX_VALUE;
        int d = 1;
        long s = sumAt(root, 1);
        while (s > 0) {
            if (s < bestSum) {
                bestSum = s;
                best = d;
            }
            d++;
            s = sumAt(root, d);
        }
        return best;
    }
}
