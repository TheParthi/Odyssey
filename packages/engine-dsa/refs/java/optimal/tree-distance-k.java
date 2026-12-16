import java.util.*;

class Solution {
    public int[] solve(TreeNode tree, int target, int k) {
        Map<TreeNode, TreeNode> parent = new HashMap<>();
        TreeNode start = null;
        Deque<TreeNode> stack = new ArrayDeque<>();
        stack.push(tree);
        while (!stack.isEmpty()) {
            TreeNode node = stack.pop();
            if (node.val == target) start = node;
            for (TreeNode child : new TreeNode[]{node.left, node.right}) {
                if (child == null) continue;
                parent.put(child, node);
                stack.push(child);
            }
        }
        Set<TreeNode> seen = new HashSet<>();
        seen.add(start);
        List<TreeNode> level = new ArrayList<>();
        level.add(start);
        for (int d = 0; d < k && !level.isEmpty(); d++) {
            List<TreeNode> next = new ArrayList<>();
            for (TreeNode node : level) {
                for (TreeNode nb : new TreeNode[]{node.left, node.right, parent.get(node)}) {
                    if (nb == null || seen.contains(nb)) continue;
                    seen.add(nb);
                    next.add(nb);
                }
            }
            level = next;
        }
        int[] out = new int[level.size()];
        for (int i = 0; i < out.length; i++) out[i] = level.get(i).val;
        Arrays.sort(out);
        return out;
    }
}
