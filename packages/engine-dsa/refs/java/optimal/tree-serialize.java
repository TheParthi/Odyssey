import java.util.*;

class Solution {
    private String serialize(TreeNode root) {
        StringBuilder sb = new StringBuilder();
        List<TreeNode> order = new ArrayList<>();
        order.add(root);
        for (int i = 0; i < order.size(); i++) {
            TreeNode node = order.get(i);
            if (i > 0) sb.append(',');
            if (node == null) {
                sb.append('#');
            } else {
                sb.append(node.val);
                order.add(node.left);
                order.add(node.right);
            }
        }
        return sb.toString();
    }

    private TreeNode deserialize(String data) {
        String[] items = data.split(",");
        if (items[0].equals("#")) return null;
        TreeNode top = new TreeNode(Integer.parseInt(items[0]));
        ArrayDeque<TreeNode> wait = new ArrayDeque<>();
        wait.add(top);
        int next = 1;
        while (!wait.isEmpty()) {
            TreeNode node = wait.poll();
            String item = items[next++];
            if (!item.equals("#")) {
                node.left = new TreeNode(Integer.parseInt(item));
                wait.add(node.left);
            }
            item = items[next++];
            if (!item.equals("#")) {
                node.right = new TreeNode(Integer.parseInt(item));
                wait.add(node.right);
            }
        }
        return top;
    }

    public TreeNode solve(TreeNode tree) {
        return deserialize(serialize(tree));
    }
}
