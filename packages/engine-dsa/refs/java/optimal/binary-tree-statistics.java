import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        if (n == 0) return new int[] { -1, 0, 0, 0 };
        List<List<Integer>> kids = new ArrayList<>();
        for (int i = 0; i < n; i++) kids.add(new ArrayList<>());
        for (int[] e : edges) kids.get(e[0]).add(e[1]);
        List<Integer> level = new ArrayList<>();
        level.add(0);
        int height = -1, leaves = 0;
        while (!level.isEmpty()) {
            height++;
            List<Integer> next = new ArrayList<>();
            for (int node : level) {
                if (kids.get(node).isEmpty()) leaves++;
                next.addAll(kids.get(node));
            }
            level = next;
        }
        return new int[] { height, n, leaves, n - leaves };
    }
}
