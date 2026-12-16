import java.util.*;

class Solution {
    private final Map<String, String> parent = new HashMap<>();

    private String find(String x) {
        parent.putIfAbsent(x, x);
        String root = x;
        while (!parent.get(root).equals(root)) root = parent.get(root);
        while (!parent.get(x).equals(root)) {
            String next = parent.get(x);
            parent.put(x, root);
            x = next;
        }
        return root;
    }

    public int solve(int[][] stones) {
        for (int[] s : stones) {
            String a = find("r" + s[0]), b = find("c" + s[1]);
            if (!a.equals(b)) parent.put(a, b);
        }
        int groups = 0;
        for (Map.Entry<String, String> e : parent.entrySet()) {
            if (e.getKey().equals(e.getValue())) groups++;
        }
        return stones.length - groups;
    }
}
