import java.util.*;

class Solution {
    public int solve(int[] workers, int[][] tasks) {
        Map<Integer, List<Integer>> groups = new HashMap<>();
        for (int[] t : tasks) groups.computeIfAbsent(t[0], z -> new ArrayList<>()).add(t[1]);
        for (List<Integer> list : groups.values()) Collections.sort(list);
        long total = 0;
        for (int w : workers) {
            List<Integer> list = groups.get(w);
            if (list != null && !list.isEmpty()) total += list.remove(list.size() - 1);
        }
        long extra = 0;
        for (List<Integer> list : groups.values()) if (!list.isEmpty()) extra = Math.max(extra, list.get(list.size() - 1));
        return (int) (total + extra);
    }
}
