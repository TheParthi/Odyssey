class Solution {
    public int[] solve(TreeNode tree, int key) {
        int pred = -1, succ = -1;
        TreeNode node = tree;
        while (node != null) {
            if (node.val < key) { pred = node.val; node = node.right; }
            else node = node.left;
        }
        node = tree;
        while (node != null) {
            if (node.val > key) { succ = node.val; node = node.left; }
            else node = node.right;
        }
        return new int[]{pred, succ};
    }
}
