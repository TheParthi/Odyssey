import java.util.*;

class Solution {
    public int[][] solve(int[][] intervals, int[] newInterval) {
        List<int[]> all = new ArrayList<>(Arrays.asList(intervals));
        all.add(newInterval);
        all.sort((a, b) -> Integer.compare(a[0], b[0]));
        List<int[]> out = new ArrayList<>();
        for (int[] iv : all) {
            int s = iv[0], e = iv[1];
            if (!out.isEmpty() && s <= out.get(out.size() - 1)[1]) {
                int[] last = out.get(out.size() - 1);
                last[1] = Math.max(last[1], e);
            } else {
                out.add(new int[] { s, e });
            }
        }
        return out.toArray(new int[0][]);
    }
}
