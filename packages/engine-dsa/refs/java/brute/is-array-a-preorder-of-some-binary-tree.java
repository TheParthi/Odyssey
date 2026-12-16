import java.util.*;

class Solution {
    public boolean solve(int[][] nodes) {
        Map<Integer, Integer> parentOf = new HashMap<>();
        for (int[] nd : nodes) parentOf.put(nd[0], nd[1]);
        if (nodes[0][1] != -1) return false;
        for (int i = 1; i < nodes.length; i++) {
            int want = nodes[i][1];
            int walker = nodes[i - 1][0];
            while (walker != -1 && walker != want) walker = parentOf.getOrDefault(walker, -1);
            if (walker == -1) return false;
        }
        return true;
    }
}
