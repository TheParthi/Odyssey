class Solution {
    public TreeNode solve(TreeNode tree, int key) {
        TreeNode parent = null;
        TreeNode node = tree;
        while (node != null && node.val != key) {
            parent = node;
            node = key < node.val ? node.left : node.right;
        }
        TreeNode top = tree;
        if (node != null) {
            if (node.left != null && node.right != null) {
                parent = node;
                TreeNode s = node.right;
                while (s.left != null) {
                    parent = s;
                    s = s.left;
                }
                node.val = s.val;
                node = s;
            }
            TreeNode child = node.left != null ? node.left : node.right;
            if (parent == null) top = child;
            else if (parent.left == node) parent.left = child;
            else parent.right = child;
        }
        return top;
    }
}
