class Solution {
    public int[] solve(TreeNode tree, int key) {
        int floor = -1, ceil = -1;
        TreeNode node = tree;
        while (node != null) {
            if (node.val == key) return new int[]{key, key};
            if (node.val < key) {
                floor = node.val;
                node = node.right;
            } else {
                ceil = node.val;
                node = node.left;
            }
        }
        return new int[]{floor, ceil};
    }
}
