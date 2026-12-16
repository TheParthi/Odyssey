import java.util.*;

class Solution {
    public int solve(TreeNode tree, int start) {
        Map<TreeNode, TreeNode> parent = new HashMap<>();
        TreeNode fire = null;
        Deque<TreeNode> stack = new ArrayDeque<>();
        stack.push(tree);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            if (node.val == start) fire = node;
            for (TreeNode child : new TreeNode[]{node.left, node.right}) {
                if (child == null) continue;
                parent.put(child, node);
                stack.push(child);
            }
        }
        Set<TreeNode> burnt = new HashSet<>();
        burnt.add(fire);
        List<TreeNode> front = new ArrayList<>();
        front.add(fire);
        int time = 0;
        while (true) {
            List<TreeNode> next = new ArrayList<>();
            for (TreeNode node : front) {
                for (TreeNode nb : new TreeNode[]{node.left, node.right, parent.get(node)}) {
                    if (nb == null || burnt.contains(nb)) continue;
                    burnt.add(nb);
                    next.add(nb);
                }
            }
            if (next.isEmpty()) return time;
            front = next;
            time++;
        }
    }
}
