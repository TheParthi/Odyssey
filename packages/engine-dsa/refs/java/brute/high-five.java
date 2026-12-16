import java.util.*;

class Solution {
    public int[][] solve(int[][] items) {
        List<Integer> ids = new ArrayList<>();
        for (int[] e : items) if (!ids.contains(e[0])) ids.add(e[0]);
        Collections.sort(ids);
        int[][] out = new int[ids.size()][];
        for (int i = 0; i < ids.size(); i++) {
            int id = ids.get(i);
            List<Integer> scores = new ArrayList<>();
            for (int[] e : items) if (e[0] == id) scores.add(e[1]);
            scores.sort(Collections.reverseOrder());
            long sum = 0;
            for (int t = 0; t < 5; t++) sum += scores.get(t);
            out[i] = new int[] { id, (int) Math.floorDiv(sum, 5L) };
        }
        return out;
    }
}
