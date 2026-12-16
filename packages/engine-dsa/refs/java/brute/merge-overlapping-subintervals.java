import java.util.*;

class Solution {
    public int[][] solve(int[][] intervals) {
        List<int[]> list = new ArrayList<>();
        for (int[] p : intervals) list.add(new int[] {p[0], p[1]});
        boolean merged = true;
        while (merged) {
            merged = false;
            for (int i = 0; i < list.size() && !merged; i++)
                for (int j = i + 1; j < list.size() && !merged; j++) {
                    int[] x = list.get(i), y = list.get(j);
                    if (x[0] <= y[1] && y[0] <= x[1]) {
                        list.set(i, new int[] {Math.min(x[0], y[0]), Math.max(x[1], y[1])});
                        list.remove(j);
                        merged = true;
                    }
                }
        }
        list.sort((x, y) -> Integer.compare(x[0], y[0]));
        return list.toArray(new int[0][]);
    }
}
