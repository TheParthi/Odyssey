import java.util.*;

class Solution {
    public int solve(int[][] tasks) {
        int[][] order = tasks.clone();
        Arrays.sort(order, (p, q) -> Integer.compare(p[0], q[0]));
        long time = 0, total = 0;
        for (int[] t : order) {
            time += t[0];
            total += t[1] - time;
        }
        return (int) total;
    }
}
