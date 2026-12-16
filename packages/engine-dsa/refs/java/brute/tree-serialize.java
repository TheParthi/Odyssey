import java.util.*;

class Solution {
    private int next;
    private String[] items;

    private void write(TreeNode node, StringBuilder sb) {
        if (sb.length() > 0) sb.append(',');
        if (node == null) { sb.append('#'); return; }
        sb.append(node.val);
        write(node.left, sb);
        write(node.right, sb);
    }

    private TreeNode read() {
        String item = items[next++];
        if (item.equals("#")) return null;
        TreeNode node = new TreeNode(Integer.parseInt(item));
        node.left = read();
        node.right = read();
        return node;
    }

    public TreeNode solve(TreeNode tree) {
        StringBuilder sb = new StringBuilder();
        write(tree, sb);
        items = sb.toString().split(",");
        next = 0;
        return read();
    }
}
