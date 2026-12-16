import java.util.*;

class Solution {
    int[][] pairs;
    Integer[] order;
    boolean[] used;
    List<int[]> route = new ArrayList<>();
    boolean place(int last) {
        if (route.size() == pairs.length) return true;
        for (int i : order) {
            if (used[i]) continue;
            if (last != -1 && pairs[i][0] != last) continue;
            used[i] = true;
            route.add(pairs[i]);
            if (place(pairs[i][1])) return true;
            route.remove(route.size() - 1);
            used[i] = false;
        }
        return false;
    }
    public int[][] solve(int[][] pairs) {
        this.pairs = pairs;
        order = new Integer[pairs.length];
        for (int i = 0; i < pairs.length; i++) order[i] = i;
        Arrays.sort(order, (x, y) -> pairs[x][0] != pairs[y][0] ? Integer.compare(pairs[x][0], pairs[y][0]) : Integer.compare(pairs[x][1], pairs[y][1]));
        used = new boolean[pairs.length];
        place(-1);
        return route.toArray(new int[0][]);
    }
}
